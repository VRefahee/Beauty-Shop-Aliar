import Setting from '../models/Setting.js';

// In-memory JWT cache (valid for 1 hour per TorobPay CPG documentation, cached for 50 minutes)
let cachedJwtToken = null;
let cachedJwtExpiresAt = 0;
let cachedConfigSignature = '';

export const TOROBPAY_MIN_AMOUNT_RIALS = 200000; // 200,000 Rials (20,000 Tomans)
export const TOROBPAY_MAX_AMOUNT_RIALS = 1000000000; // 1,000,000,000 Rials (100,000,000 Tomans)

// Status mappings from TorobPay CPG docs (Pages 27-28)
export const TOROBPAY_STATUS_MAP = {
  PENDING: {
    apiStatus: 'PENDING',
    internalStates: ['NEW', 'IPG', 'W_FOR_VERIFY'],
    labelFa: 'در انتظار پرداخت / تایید اولیه (PENDING)',
    badgeColor: 'amber',
  },
  VERIFY: {
    apiStatus: 'VERIFY',
    internalStates: ['W_FOR_SETTLE'],
    labelFa: 'تایید شده - در انتظار نهایی‌سازی Settle (VERIFY)',
    badgeColor: 'blue',
  },
  SETTLE: {
    apiStatus: 'SETTLE',
    internalStates: ['ONGOING', 'PAID', 'UPDATED'],
    labelFa: 'نهایی شده و فعال (SETTLE / ONGOING)',
    badgeColor: 'emerald',
  },
  REVERT: {
    apiStatus: 'REVERT',
    internalStates: ['FAILED', 'CANCELED'],
    labelFa: 'لغو شده / بازگشت وجه (REVERT / CANCELED)',
    badgeColor: 'rose',
  },
  NEW: {
    apiStatus: 'PENDING',
    internalStates: ['NEW'],
    labelFa: 'ایجاد شده در درگاه (NEW)',
    badgeColor: 'amber',
  },
  IPG: {
    apiStatus: 'PENDING',
    internalStates: ['IPG'],
    labelFa: 'کاربر در صفحه پرداخت درگاه (IPG)',
    badgeColor: 'amber',
  },
  W_FOR_VERIFY: {
    apiStatus: 'PENDING',
    internalStates: ['W_FOR_VERIFY'],
    labelFa: 'پرداخت شده - در انتظار Verify مرچنت (W_FOR_VERIFY)',
    badgeColor: 'amber',
  },
  W_FOR_SETTLE: {
    apiStatus: 'VERIFY',
    internalStates: ['W_FOR_SETTLE'],
    labelFa: 'تایید شده - در انتظار Settle نهایی (W_FOR_SETTLE)',
    badgeColor: 'blue',
  },
  ONGOING: {
    apiStatus: 'SETTLE',
    internalStates: ['ONGOING'],
    labelFa: 'نهایی شده و فعال (ONGOING)',
    badgeColor: 'emerald',
  },
  PAID: {
    apiStatus: 'SETTLE',
    internalStates: ['PAID'],
    labelFa: 'تسویه شده کامل (PAID)',
    badgeColor: 'emerald',
  },
  UPDATED: {
    apiStatus: 'SETTLE',
    internalStates: ['UPDATED'],
    labelFa: 'به‌روزرسانی شده (UPDATED)',
    badgeColor: 'indigo',
  },
  FAILED: {
    apiStatus: 'REVERT',
    internalStates: ['FAILED'],
    labelFa: 'ناموفق (FAILED)',
    badgeColor: 'rose',
  },
  CANCELED: {
    apiStatus: 'REVERT',
    internalStates: ['CANCELED'],
    labelFa: 'لغو و عودت وجه شده (CANCELED)',
    badgeColor: 'rose',
  },
};

/**
 * Translate TorobPay error codes to user-friendly Persian descriptions
 */
export function translateTorobpayError(code, defaultMessage = '', httpStatus = 400) {
  const numericCode = Number(code);
  const errorMap = {
    1000:
      httpStatus === 401 || httpStatus === 403
        ? 'مرچنت در درگاه ترب‌پی احراز هویت نشده است یا هدر Authorization نامعتبر است.'
        : 'پارامتر الزامی (amount یا paymentToken) به درگاه ترب‌پی ارسال نشده است.',
    1003: 'داده‌های ورودی ارسالی به درگاه ترب‌پی معتبر نیستند (invalid input).',
    1005: 'توکن پرداخت ارائه‌شده معتبر نیست یا منقضی شده است (invalid token).',
    1007: 'سفارشی با این توکن پرداخت در ترب‌پی یافت نشد (no order).',
    1011:
      httpStatus === 403
        ? 'فرمت Base64 هدر احراز هویت ترب‌پی اشتباه است.'
        : 'مبلغ تراکنش خارج از محدوده مجاز ترب‌پی (۲۰۰,۰۰۰ تا ۱,۰۰۰,۰۰۰,۰۰۰ ریال) است یا خطا در ثبت سفارش.',
    1016: 'سفارش‌های دارای کد تخفیف در درگاه ترب‌پی اجازه ویرایش (Update) ندارند.',
    1017: 'مرچنتی با این Client ID و Client Secret در ترب‌پی یافت نشد.',
    1023: 'فیلدهای نام کاربری (username) یا رمز عبور (password) مرچنت ارسال نشده‌اند.',
    1048: 'توکن پرداخت به سفارش مربوط به این مرچنت تعلق ندارد (not matching token and order).',
    1053: 'وضعیت فعلی سفارش در ترب‌پی برای انجام این عملیات مجاز نیست (invalid order state).',
    1065: 'بیش از ۳۰ دقیقه از زمان پرداخت گذشته است؛ برای لغو سفارش از سرویس Cancel استفاده نمایید (too late for revert).',
    1099: 'حساب مرچنت در درگاه ترب‌پی غیرفعال یا حذف شده است (merchant inactive).',
  };

  return errorMap[numericCode] || defaultMessage || 'خطا در ارتباط با درگاه خرید اعتباری ترب‌پی.';
}

/**
 * Resolve TorobPay configuration from Environment Variables + Database Settings
 */
export async function getTorobpayConfig() {
  let dbSetting = null;
  try {
    dbSetting = await Setting.findOne().lean();
  } catch {}

  const enabled = dbSetting?.torobpayEnabled !== undefined ? Boolean(dbSetting.torobpayEnabled) : true;
  const rawBaseUrl =
    process.env.TOROBPAY_BASE_URL ||
    dbSetting?.torobpayBaseUrl ||
    'https://cpg.torobpay.com';
  const baseUrl = rawBaseUrl.trim().replace(/\/+$/, '');

  const clientId = (process.env.TOROBPAY_CLIENT_ID || dbSetting?.torobpayClientId || '').trim();
  const clientSecret = (process.env.TOROBPAY_CLIENT_SECRET || dbSetting?.torobpayClientSecret || '').trim();
  const username = (process.env.TOROBPAY_USERNAME || dbSetting?.torobpayUsername || '').trim();
  const password = (process.env.TOROBPAY_PASSWORD || dbSetting?.torobpayPassword || '').trim();

  const isExplicitSandbox =
    clientId.toLowerCase() === 'sandbox' || username.toLowerCase() === 'sandbox';

  const hasLiveCredentials =
    Boolean(clientId && clientSecret && username && password) && !isExplicitSandbox;

  return {
    enabled,
    baseUrl,
    clientId,
    clientSecret,
    username,
    password,
    hasLiveCredentials,
    isSandbox: !hasLiveCredentials,
  };
}

/**
 * Normalize Iranian mobile number to 09xxxxxxxxx format
 */
export function normalizeMobile(phone) {
  if (!phone) return '09120000000';
  let p = String(phone)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\D/g, '')
    .trim();
  if (p.startsWith('0098')) p = p.slice(4);
  else if (p.startsWith('98')) p = p.slice(2);
  if (p.length === 10 && p.startsWith('9')) p = '0' + p;
  return /^09\d{9}$/.test(p) ? p : '09120000000';
}

/**
 * Normalize 10-digit postal code
 */
export function normalizePostalCode(postalCode) {
  if (!postalCode) return '1111111111';
  const clean = String(postalCode)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\D/g, '')
    .trim();
  return clean.length === 10 ? clean : clean.padEnd(10, '1').slice(0, 10);
}

/**
 * Build TorobPay cartList structure according to Pages 14-16 & 33-34 of CPG Docs
 * Note: All monetary values in cartList & cartItems are in Rials (Tomans * 10).
 */
export function buildTorobpayCartList({
  cartId,
  items = [],
  finalAmountToman = 0,
  shippingFeeToman = 0,
  taxAmountToman = 0,
}) {
  const totalAmountRials = Math.round(Number(finalAmountToman || 0) * 10);
  const shippingAmountRials = Math.round(Number(shippingFeeToman || 0) * 10);
  const taxAmountRials = Math.round(Number(taxAmountToman || 0) * 10);

  const cartItems = items.map((item, idx) => {
    const prodId = String(item.product?._id || item.product || item.id || `item-${idx + 1}`);
    const unitPriceToman = Number(item.price || 0);
    const count = Math.max(1, Math.round(Number(item.quantity || item.count || 1)));
    const itemAmountRials = Math.round(unitPriceToman * 10);

    return {
      id: prodId,
      name: String(item.nameFa || item.name || 'محصول آرایشی و بهداشتی').trim(),
      count,
      amount: itemAmountRials,
      category: String(item.category || 'لوازم آرایشی و بهداشتی').trim(),
      commissionType: 0,
    };
  });

  return [
    {
      cartId: String(cartId || `CART-${Date.now()}`),
      totalAmount: totalAmountRials,
      taxAmount: taxAmountRials,
      shippingAmount: shippingAmountRials,
      isTaxIncluded: true,
      isShipmentIncluded: true,
      cartItems,
    },
  ];
}

/**
 * 1. Endpoint: POST /api/online/v1/oauth/token (Pages 4-6)
 * Generates or returns cached JWT token for TorobPay API requests.
 */
export async function getTorobpayJwtToken(forceRefresh = false) {
  const config = await getTorobpayConfig();

  if (!config.hasLiveCredentials) {
    return {
      isSandbox: true,
      accessToken: `SANDBOX_JWT_${Date.now()}`,
    };
  }

  const signature = `${config.baseUrl}|${config.clientId}|${config.username}`;
  const now = Date.now();

  if (
    !forceRefresh &&
    cachedJwtToken &&
    cachedConfigSignature === signature &&
    now < cachedJwtExpiresAt
  ) {
    return {
      isSandbox: false,
      accessToken: cachedJwtToken,
    };
  }

  const basicCredentials = Buffer.from(`${config.clientId}:${config.clientSecret}`, 'utf8').toString('base64');
  const url = `${config.baseUrl}/api/online/v1/oauth/token`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicCredentials}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      username: config.username,
      password: config.password,
    }),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  const token = data?.access_token || data?.response?.access_token;

  if (!response.ok || !token) {
    const errCode = data?.error?.code || response.status;
    const rawMsg = data?.error?.user_message || data?.error?.message || data?.message || '';
    const translated = translateTorobpayError(errCode, rawMsg, response.status);
    const err = new Error(translated);
    err.status = response.status || 403;
    err.torobpayError = data?.error || {
      code: errCode,
      message: rawMsg || 'OAuth token generation failed',
      data: null,
      user_message: translated,
    };
    throw err;
  }

  // Cache for 50 minutes (token is valid for 60 minutes per page 5)
  cachedJwtToken = token;
  cachedJwtExpiresAt = now + 50 * 60 * 1000;
  cachedConfigSignature = signature;

  return {
    isSandbox: false,
    accessToken: token,
  };
}

/**
 * Internal helper to perform authenticated requests to TorobPay CPG with auto-retry on 401
 */
async function torobpayAuthenticatedFetch(endpointPath, { method = 'GET', body = null } = {}) {
  const config = await getTorobpayConfig();
  let { accessToken } = await getTorobpayJwtToken(false);

  const makeCall = async (jwtToken) => {
    const url = `${config.baseUrl}${endpointPath.startsWith('/') ? '' : '/'}${endpointPath}`;
    const headers = {
      Authorization: `Bearer ${jwtToken}`,
      Accept: 'application/json',
    };
    if (body !== null) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(url, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });

    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    return { res, data };
  };

  let { res, data } = await makeCall(accessToken);

  // If 401 Unauthorized (token expired early), refresh token once and retry
  if (res.status === 401) {
    const refreshed = await getTorobpayJwtToken(true);
    accessToken = refreshed.accessToken;
    ({ res, data } = await makeCall(accessToken));
  }

  if (!res.ok || data?.successful === false) {
    const errObj = data?.error || {};
    const code = errObj.code || res.status;
    const rawMsg = errObj.user_message || errObj.message || data?.message || '';
    const userMessage = translateTorobpayError(code, rawMsg, res.status);

    return {
      successful: false,
      httpStatus: res.status || 400,
      error: {
        code,
        message: errObj.message || rawMsg || 'TorobPay API Error',
        data: errObj.data ?? null,
        user_message: errObj.user_message || userMessage,
        translated_message: userMessage,
      },
    };
  }

  return {
    successful: true,
    httpStatus: res.status || 200,
    response: data?.response !== undefined ? data.response : data,
  };
}

/**
 * 2. Endpoint: GET /api/online/offer/v1/eligible?amount={amountInRials} (Pages 7-9)
 * Checks merchant and amount eligibility before displaying TorobPay in checkout.
 */
export async function checkTorobpayEligibility(amountInRials) {
  const config = await getTorobpayConfig();

  if (!config.enabled) {
    return {
      successful: true,
      httpStatus: 200,
      response: {
        eligible: false,
        title_message: 'پرداخت اقساطی با ترب‌پی',
        description: 'درگاه خرید اعتباری ترب‌پی در حال حاضر غیرفعال است.',
      },
    };
  }

  const numericAmount = Math.round(Number(amountInRials));

  if (!numericAmount || isNaN(numericAmount)) {
    return {
      successful: false,
      httpStatus: 400,
      error: {
        code: 1000,
        message: 'no amount found.',
        data: null,
        user_message: 'پارامتر مبلغ (amount) ارسال نشده است.',
      },
    };
  }

  // Page 9: Minimum amount 200,000 Rials, maximum 1,000,000,000 Rials
  if (numericAmount < TOROBPAY_MIN_AMOUNT_RIALS || numericAmount > TOROBPAY_MAX_AMOUNT_RIALS) {
    return {
      successful: false,
      httpStatus: 400,
      response: {
        eligible: false,
        title_message: 'پرداخت اقساطی با ترب‌پی',
        description: 'مبلغ سفارش خارج از محدوده مجاز خرید اقساطی ترب‌پی است.',
      },
      error: {
        code: 1011,
        message: 'Invalid amount',
        data: null,
        user_message: 'مبلغ سفارش برای خرید اقساطی ترب‌پی باید بین ۲۰,۰۰۰ تا ۱۰۰,۰۰۰,۰۰۰ تومان (۲۰۰,۰۰۰ تا ۱ میلیارد ریال) باشد.',
      },
    };
  }

  if (!config.hasLiveCredentials) {
    if (process.env.NODE_ENV === 'production') {
      return {
        successful: true,
        isSandbox: false,
        httpStatus: 200,
        response: {
          eligible: false,
          title_message: 'پرداخت اقساطی با ترب‌پی',
          description: 'اطلاعات درگاه ترب‌پی تنظیم نشده است.',
        },
      };
    }
    return {
      successful: true,
      isSandbox: true,
      httpStatus: 200,
      response: {
        eligible: true,
        title_message: 'پرداخت اقساطی با ترب پی',
        description: 'دریافت اعتبار و خرید در ۴ قسط بدون کارمزد با ترب‌پی',
      },
    };
  }

  return await torobpayAuthenticatedFetch(
    `/api/online/offer/v1/eligible?amount=${numericAmount}`,
    { method: 'GET' }
  );
}

/**
 * 3. Endpoint: POST /api/online/payment/v1/token (Pages 11-17)
 * Issues a paymentToken and paymentPageUrl for redirecting the customer to TorobPay.
 */
export async function requestTorobpayPaymentToken(payload, { callbackUrl } = {}) {
  const config = await getTorobpayConfig();

  if (!config.hasLiveCredentials) {
    if (process.env.NODE_ENV === 'production') {
      return {
        successful: false,
        isSandbox: false,
        httpStatus: 503,
        error: {
          code: 1017,
          message: 'TorobPay credentials not configured in production',
          data: null,
          user_message: 'درگاه خرید اعتباری ترب‌پی هنوز پیکربندی نشده است.',
        },
      };
    }
    const mockPaymentToken = `TP_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const mockPageUrl = `${callbackUrl}?gateway=torobpay&transactionId=${encodeURIComponent(
      payload.transactionId
    )}&state=OK&amount=${encodeURIComponent(payload.amount)}&paymentToken=${encodeURIComponent(
      mockPaymentToken
    )}`;

    return {
      successful: true,
      isSandbox: true,
      httpStatus: 200,
      response: {
        paymentToken: mockPaymentToken,
        paymentPageUrl: mockPageUrl,
      },
    };
  }

  return await torobpayAuthenticatedFetch('/api/online/payment/v1/token', {
    method: 'POST',
    body: payload,
  });
}

/**
 * 4. Endpoint: POST /api/online/payment/v1/verify (Pages 18-20)
 * Verifies a payment in W_FOR_VERIFY state and transitions it to W_FOR_SETTLE.
 */
export async function verifyTorobpayPayment(paymentToken, fallbackTransactionId = '') {
  const config = await getTorobpayConfig();

  if (!paymentToken) {
    return {
      successful: false,
      httpStatus: 400,
      error: {
        code: 1005,
        message: 'invalid token',
        data: null,
        user_message: 'توکن پرداخت (paymentToken) ارسال نشده یا نامعتبر است.',
      },
    };
  }

  if (!config.hasLiveCredentials || String(paymentToken).startsWith('TP_')) {
    return {
      successful: true,
      isSandbox: true,
      httpStatus: 200,
      response: {
        transactionId: fallbackTransactionId || `TXN-${Date.now()}`,
      },
    };
  }

  return await torobpayAuthenticatedFetch('/api/online/payment/v1/verify', {
    method: 'POST',
    body: { paymentToken: String(paymentToken) },
  });
}

/**
 * 5. Endpoint: POST /api/online/payment/v1/settle (Pages 21-22)
 * Finalizes an order after verify (W_FOR_SETTLE -> ONGOING).
 */
export async function settleTorobpayPayment(paymentToken, fallbackTransactionId = '') {
  const config = await getTorobpayConfig();

  if (!paymentToken) {
    return {
      successful: false,
      httpStatus: 400,
      error: {
        code: 1005,
        message: 'invalid token',
        data: null,
        user_message: 'توکن پرداخت (paymentToken) ارسال نشده یا نامعتبر است.',
      },
    };
  }

  if (!config.hasLiveCredentials || String(paymentToken).startsWith('TP_')) {
    return {
      successful: true,
      isSandbox: true,
      httpStatus: 200,
      response: {
        transactionId: fallbackTransactionId || `TXN-${Date.now()}`,
      },
    };
  }

  return await torobpayAuthenticatedFetch('/api/online/payment/v1/settle', {
    method: 'POST',
    body: { paymentToken: String(paymentToken) },
  });
}

/**
 * 6. Endpoint: POST /api/online/payment/v1/revert (Pages 24-25)
 * Reverts an order in W_FOR_VERIFY state (< 30 minutes after payment) and refunds customer immediately.
 */
export async function revertTorobpayPayment(paymentToken, fallbackTransactionId = '') {
  const config = await getTorobpayConfig();

  if (!paymentToken) {
    return {
      successful: false,
      httpStatus: 400,
      error: {
        code: 1005,
        message: 'invalid token',
        data: null,
        user_message: 'توکن پرداخت (paymentToken) ارسال نشده یا نامعتبر است.',
      },
    };
  }

  if (!config.hasLiveCredentials || String(paymentToken).startsWith('TP_')) {
    return {
      successful: true,
      isSandbox: true,
      httpStatus: 200,
      response: {
        transactionId: fallbackTransactionId || `TXN-${Date.now()}`,
      },
    };
  }

  return await torobpayAuthenticatedFetch('/api/online/payment/v1/revert', {
    method: 'POST',
    body: { paymentToken: String(paymentToken) },
  });
}

/**
 * 7. Endpoint: GET /api/online/payment/v1/status?paymentToken=... (Pages 26-28)
 * Inquires the current status of the order in TorobPay (PENDING, VERIFY, SETTLE, REVERT).
 */
export async function getTorobpayPaymentStatus(paymentToken, fallbackOrder = null) {
  const config = await getTorobpayConfig();

  if (!paymentToken) {
    return {
      successful: false,
      httpStatus: 400,
      error: {
        code: 1000,
        message: 'no amount found.',
        data: null,
        user_message: 'پارامتر paymentToken ارسال نشده است.',
      },
    };
  }

  if (!config.hasLiveCredentials || String(paymentToken).startsWith('TP_')) {
    const internalState = fallbackOrder?.torobpayStatus || 'ONGOING';
    const mapped = TOROBPAY_STATUS_MAP[internalState] || TOROBPAY_STATUS_MAP.SETTLE;
    return {
      successful: true,
      isSandbox: true,
      httpStatus: 200,
      response: {
        status: mapped.apiStatus,
        amount: Math.round((fallbackOrder?.finalAmount || 0) * 10),
        transactionId: fallbackOrder?.transactionId || fallbackOrder?.trackingCode || 'txn-sandbox',
      },
    };
  }

  return await torobpayAuthenticatedFetch(
    `/api/online/payment/v1/status?paymentToken=${encodeURIComponent(String(paymentToken))}`,
    { method: 'GET' }
  );
}

/**
 * 8. Endpoint: POST /api/online/payment/v1/cancel (Pages 29-30)
 * Cancels an order (W_FOR_VERIFY, W_FOR_SETTLE, ONGOING) and refunds via Shaparak (<30m) or Paya (>30m).
 */
export async function cancelTorobpayPayment(paymentToken, fallbackTransactionId = '') {
  const config = await getTorobpayConfig();

  if (!paymentToken) {
    return {
      successful: false,
      httpStatus: 400,
      error: {
        code: 1005,
        message: 'invalid token',
        data: null,
        user_message: 'توکن پرداخت (paymentToken) ارسال نشده یا نامعتبر است.',
      },
    };
  }

  if (!config.hasLiveCredentials || String(paymentToken).startsWith('TP_')) {
    return {
      successful: true,
      isSandbox: true,
      httpStatus: 200,
      response: {
        transactionId: fallbackTransactionId || `TXN-${Date.now()}`,
      },
    };
  }

  return await torobpayAuthenticatedFetch('/api/online/payment/v1/cancel', {
    method: 'POST',
    body: { paymentToken: String(paymentToken) },
  });
}

/**
 * 9. Endpoint: POST /api/online/payment/v1/update (Pages 32-35)
 * Updates an active (ONGOING) order with a strictly lower total amount and updated cartList.
 */
export async function updateTorobpayOrder(payload, fallbackTransactionId = '') {
  const config = await getTorobpayConfig();

  if (!payload?.paymentToken) {
    return {
      successful: false,
      httpStatus: 400,
      error: {
        code: 1005,
        message: 'invalid token',
        data: null,
        user_message: 'توکن پرداخت (paymentToken) ارسال نشده یا نامعتبر است.',
      },
    };
  }

  if (!config.hasLiveCredentials || String(payload.paymentToken).startsWith('TP_')) {
    return {
      successful: true,
      isSandbox: true,
      httpStatus: 200,
      response: {
        transactionId: fallbackTransactionId || `TXN-${Date.now()}`,
      },
    };
  }

  return await torobpayAuthenticatedFetch('/api/online/payment/v1/update', {
    method: 'POST',
    body: payload,
  });
}
