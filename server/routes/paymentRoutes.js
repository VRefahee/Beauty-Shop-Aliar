import express from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import {
  TOROBPAY_MIN_AMOUNT_RIALS,
  TOROBPAY_MAX_AMOUNT_RIALS,
  TOROBPAY_STATUS_MAP,
  getTorobpayConfig,
  getTorobpayJwtToken,
  checkTorobpayEligibility,
  requestTorobpayPaymentToken,
  verifyTorobpayPayment,
  settleTorobpayPayment,
  revertTorobpayPayment,
  getTorobpayPaymentStatus,
  cancelTorobpayPayment,
  updateTorobpayOrder,
  buildTorobpayCartList,
  normalizeMobile,
  normalizePostalCode,
} from '../services/torobpayService.js';

const router = express.Router();

const BITPAY_API_KEY =
  process.env.BITPAY_API_KEY || 'beeb0-d5888-04324-f2ff2-9f9cc0abc912915aef5b989b4d81';
const BITPAY_GATEWAY_ID = process.env.BITPAY_GATEWAY_ID || '296672';

// Helper to deduct stock when order is successfully paid
const deductOrderStock = async (items) => {
  if (!items || !items.length) return;
  for (const item of items) {
    const prodId = item.product?._id || item.product || item.productId;
    const qty = Number(item.quantity) || 1;
    if (prodId) {
      try {
        const dbProd = await Product.findById(prodId);
        if (dbProd) {
          const currentStock =
            dbProd.stock !== undefined ? dbProd.stock : (dbProd.stockCount ?? 10);
          const newStock = Math.max(0, currentStock - qty);
          dbProd.stock = newStock;
          dbProd.stockCount = newStock;
          dbProd.inStock = newStock > 0;
          await dbProd.save();
        }
      } catch (err) {
        console.error('Error deducting stock for product:', prodId, err);
      }
    }
  }
};

// Helper to restore stock when a paid order is reverted or cancelled
const restoreOrderStock = async (items) => {
  if (!items || !items.length) return;
  for (const item of items) {
    const prodId = item.product?._id || item.product || item.productId;
    const qty = Number(item.quantity) || 1;
    if (prodId) {
      try {
        const dbProd = await Product.findById(prodId);
        if (dbProd) {
          const currentStock =
            dbProd.stock !== undefined ? dbProd.stock : (dbProd.stockCount ?? 0);
          const newStock = currentStock + qty;
          dbProd.stock = newStock;
          dbProd.stockCount = newStock;
          dbProd.inStock = newStock > 0;
          await dbProd.save();
        }
      } catch (err) {
        console.error('Error restoring stock for product:', prodId, err);
      }
    }
  }
};

// Helper to reliably determine the client URL matching the live merchant domain
const resolveClientUrl = (req) => {
  if (process.env.NODE_ENV === 'production') {
    return 'https://selurabeauty.ir';
  }
  const origin = req.headers.origin || req.headers.referer || '';
  if (origin) {
    try {
      const urlObj = new URL(origin);
      if (
        urlObj.hostname === 'selurabeauty.ir' ||
        urlObj.hostname.endsWith('.selurabeauty.ir')
      ) {
        return `https://${urlObj.host}`;
      }
      if (urlObj.hostname.endsWith('.liara.run')) {
        return `https://${urlObj.host}`;
      }
      if (urlObj.hostname === 'localhost' || urlObj.hostname === '127.0.0.1') {
        return `${urlObj.protocol}//${urlObj.host}`;
      }
    } catch {}
  }
  return process.env.CLIENT_URL || 'http://localhost:5173';
};

// Helper to locate an order by paymentToken, transactionId, trackingCode, or orderId
const findTorobpayOrder = async ({ orderId, paymentToken, transactionId, trackingCode }) => {
  const orConditions = [];
  if (orderId && /^[0-9a-fA-F]{24}$/.test(String(orderId))) {
    orConditions.push({ _id: orderId });
  }
  if (paymentToken) {
    orConditions.push({ paymentToken: String(paymentToken) });
    orConditions.push({ authority: String(paymentToken) });
    orConditions.push({ idGet: String(paymentToken) });
  }
  if (transactionId) {
    orConditions.push({ transactionId: String(transactionId) });
    orConditions.push({ trackingCode: String(transactionId) });
  }
  if (trackingCode) {
    orConditions.push({ trackingCode: String(trackingCode) });
    orConditions.push({ transactionId: String(trackingCode) });
  }
  if (!orConditions.length) return null;
  return await Order.findOne({ $or: orConditions });
};

// =============================================================
// PART A: BITPAY PAYMENT GATEWAY (SHAPARAK)
// =============================================================

// 1. BitPay Payment Request
router.post('/bitpay/request', async (req, res) => {
  try {
    const {
      customer,
      items,
      totalPrice,
      discountAmount,
      shippingFee,
      finalAmount,
      userId,
    } = req.body;

    if (!customer || !items || !items.length || !finalAmount) {
      return res.status(400).json({ success: false, message: 'اطلاعات سفارش ناقص است.' });
    }

    // Comprehensive stock validation before initiating BitPay transaction
    for (const item of items) {
      const prodId = item.product?._id || item.product || item.productId;
      const qty = Number(item.quantity) || 1;
      if (prodId) {
        const dbProd = await Product.findById(prodId);
        if (!dbProd) {
          return res.status(400).json({
            success: false,
            message: `محصول «${item.nameFa || 'مورد نظر'}» در سیستم یافت نشد.`,
          });
        }
        const availableStock =
          dbProd.stock !== undefined
            ? dbProd.stock
            : dbProd.stockCount !== undefined
              ? dbProd.stockCount
              : 0;
        if (!dbProd.inStock || availableStock <= 0) {
          return res.status(400).json({
            success: false,
            message: `محصول «${dbProd.nameFa}» ناموجود است و قابل سفارش نمی‌باشد.`,
          });
        }
        if (qty > availableStock) {
          return res.status(400).json({
            success: false,
            message: `تعداد درخواستی برای محصول «${dbProd.nameFa}» (${qty} عدد) بیشتر از موجودی انبار (${availableStock} عدد) است.`,
          });
        }
      }
    }

    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const trackingCode = `BTY-${randomSuffix}`;

    const clientUrl = resolveClientUrl(req);
    const callbackUrl = `${clientUrl}/payment/callback`;

    // Create Order in pending state
    const newOrder = new Order({
      trackingCode,
      userId: userId || null,
      paymentMethod: 'درگاه آنلاین بیت‌پی (BitPay / شاپرک)',
      paymentGateway: 'bitpay',
      customer,
      items,
      totalPrice,
      discountAmount: discountAmount || 0,
      shippingFee: shippingFee || 0,
      finalAmount,
      paymentStatus: 'pending',
      status: 'pending',
      timeline: [
        {
          status: 'pending',
          title: 'ثبت سفارش و شروع فرآیند پرداخت',
          description: 'سفارش ثبت گردید و خریدار در حال انتقال به درگاه پرداخت بیت‌پی و شاپرک است.',
          date: new Date(),
        },
      ],
    });

    // BitPay expects amount in Rials (Tomans * 10)
    const amountInRials = Math.round(finalAmount * 10);

    const postParams = new URLSearchParams();
    postParams.append('api', BITPAY_API_KEY);
    postParams.append('amount', String(amountInRials));
    postParams.append('redirect', callbackUrl);
    postParams.append('factorId', trackingCode);
    postParams.append('name', customer.name || 'مشتری سلورا بیوتی');
    if (customer.email) postParams.append('email', customer.email);
    postParams.append('description', `خرید سفارش ${trackingCode} از فروشگاه سلورا بیوتی`);

    console.log(
      `[BitPay Request] Initiating payment for order ${trackingCode}, Amount: ${amountInRials} Rials`
    );

    const bitpayResponse = await fetch('https://bitpay.ir/payment/gateway-send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: postParams.toString(),
    });

    const rawResult = (await bitpayResponse.text()).trim();
    console.log(`[BitPay Request Result] Response body:`, rawResult);

    const numericResult = Number(rawResult);

    if (!isNaN(numericResult) && numericResult > 0) {
      const idGet = String(rawResult);
      newOrder.authority = idGet;
      newOrder.idGet = idGet;
      await newOrder.save();

      const paymentUrl = `https://bitpay.ir/payment/gateway-${idGet}-get`;

      return res.json({
        success: true,
        source: 'bitpay_live',
        id_get: idGet,
        authority: idGet,
        trackingCode,
        paymentUrl,
      });
    }

    // Handle known error codes from BitPay
    let errorMessage = 'خطا در ارتباط با درگاه پرداخت بیت‌پی.';
    if (rawResult === '-1') {
      errorMessage = 'کلید درگاه (API) نامعتبر است.';
    } else if (rawResult === '-2') {
      errorMessage = 'مبلغ پرداختی نامعتبر است یا کمتر از سقف مجاز شاپرک می‌باشد.';
    } else if (rawResult === '-3') {
      errorMessage = 'آدرس بازگشت (Redirect URL) نامعتبر است.';
    } else if (rawResult === '-4') {
      errorMessage = 'درگاه پرداخت در حالت معلق یا غیرفعال است.';
    }

    console.warn(`[BitPay Live Notice] Gateway returned error code: ${rawResult} (${errorMessage})`);

    // In non-production or when live gateway is inactive, fallback to sandbox simulation
    if (process.env.NODE_ENV !== 'production' || BITPAY_API_KEY === 'sandbox') {
      console.log('[BitPay Sandbox] Initiating sandbox simulation for testing...');
      const mockIdGet = `BP-${Date.now()}`;
      newOrder.authority = mockIdGet;
      newOrder.idGet = mockIdGet;
      await newOrder.save();

      const paymentUrl = `${callbackUrl}?trans_id=TRX-${Math.floor(
        100000 + Math.random() * 900000
      )}&id_get=${mockIdGet}`;
      return res.json({
        success: true,
        source: 'bitpay_sandbox',
        isSandbox: true,
        id_get: mockIdGet,
        authority: mockIdGet,
        trackingCode,
        paymentUrl,
      });
    }

    return res.status(400).json({ success: false, message: errorMessage, errorCode: rawResult });
  } catch (error) {
    console.error('BitPay payment request error:', error);
    res
      .status(500)
      .json({ success: false, message: 'خطا در برقراری ارتباط با درگاه پرداخت بیت‌پی.' });
  }
});

// 2. BitPay Verify Payment
router.post('/bitpay/verify', async (req, res) => {
  try {
    const { trans_id, id_get } = req.body;

    if (!id_get || !trans_id) {
      return res.status(400).json({
        success: false,
        message: 'شناسه تراکنش و کد پیگیری درگاه (trans_id و id_get) الزامی است.',
      });
    }

    // Locate order by authority or idGet
    const order = await Order.findOne({
      $or: [{ authority: String(id_get) }, { idGet: String(id_get) }],
    });

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: 'سفارشی با این شناسه پرداخت یافت نشد.' });
    }

    // Already paid check
    if (order.paymentStatus === 'paid') {
      return res.json({
        success: true,
        message: 'این سفارش قبلاً با موفقیت پرداخت و تایید شده است.',
        alreadyVerified: true,
        refId: order.refId || order.transId,
        trackingCode: order.trackingCode,
        order,
      });
    }

    // Sandbox / Test Verification Mode
    if (String(id_get).startsWith('BP-') || order.idGet?.startsWith('BP-')) {
      const mockTransId = String(trans_id || `TRX-${Date.now().toString().slice(-6)}`);
      order.paymentStatus = 'paid';
      order.status = 'processing';
      order.refId = mockTransId;
      order.transId = mockTransId;
      order.timeline.push({
        status: 'paid',
        title: 'پرداخت موفق بیت‌پی (شبیه‌ساز شاپرک)',
        description: `پرداخت آنلاین با شماره پیگیری بانکی ${mockTransId} با موفقیت تایید گردید.`,
        date: new Date(),
      });
      await order.save();
      await deductOrderStock(order.items);

      return res.json({
        success: true,
        isSandbox: true,
        message: 'پرداخت با موفقیت انجام شد و سفارش شما تایید گردید (محیط آزمایشی بیت‌پی).',
        refId: mockTransId,
        trackingCode: order.trackingCode,
        order,
      });
    }

    // Verify transaction with BitPay
    const verifyParams = new URLSearchParams();
    verifyParams.append('api', BITPAY_API_KEY);
    verifyParams.append('trans_id', String(trans_id));
    verifyParams.append('id_get', String(id_get));

    console.log(`[BitPay Verify] Verifying trans_id: ${trans_id}, id_get: ${id_get}`);

    const verifyRes = await fetch('https://bitpay.ir/payment/gateway-result-second', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: verifyParams.toString(),
    });

    const verifyResult = (await verifyRes.text()).trim();
    console.log(`[BitPay Verify Result]:`, verifyResult);

    if (verifyResult === '1') {
      order.paymentStatus = 'paid';
      order.status = 'processing';
      order.refId = String(trans_id);
      order.transId = String(trans_id);
      order.timeline.push({
        status: 'paid',
        title: 'پرداخت موفق بیت‌پی (شاپرک)',
        description: `پرداخت آنلاین با شماره پیگیری بانکی ${trans_id} با موفقیت تایید گردید.`,
        date: new Date(),
      });
      await order.save();
      await deductOrderStock(order.items);

      return res.json({
        success: true,
        message: 'پرداخت با موفقیت انجام شد و سفارش شما تایید گردید.',
        refId: String(trans_id),
        trackingCode: order.trackingCode,
        order,
      });
    }

    // If verification failed
    order.paymentStatus = 'failed';
    order.timeline.push({
      status: 'failed',
      title: 'پرداخت ناموفق',
      description: `تراکنش درگاه بیت‌پی تایید نشد (کد خطا: ${verifyResult}).`,
      date: new Date(),
    });
    await order.save();

    let failMsg = 'تراکنش پرداخت توسط بانک یا درگاه بیت‌پی تایید نگردید.';
    if (verifyResult === '-1') failMsg = 'کلید درگاه (API) نامعتبر است.';
    else if (verifyResult === '-2')
      failMsg = 'شناسه تراکنش (trans_id) یا شناسه پرداخت (id_get) نامعتبر است.';
    else if (verifyResult === '-3') failMsg = 'این تراکنش قبلاً استعلام و تایید گردیده است.';
    else if (verifyResult === '-4')
      failMsg = 'تراکنش انجام نشده است یا مبلغ پرداخت‌شده مطابقت ندارد.';

    return res.status(400).json({
      success: false,
      message: failMsg,
      errorCode: verifyResult,
      trackingCode: order.trackingCode,
      order,
    });
  } catch (error) {
    console.error('BitPay verify error:', error);
    res.status(500).json({ success: false, message: 'خطای سرور در تایید تراکنش بیت‌پی.' });
  }
});

// =============================================================
// PART B: TOROBPAY CREDIT PAYMENT GATEWAY (CPG - درگاه خرید اعتباری ترب‌پی)
// =============================================================

/**
 * 1. Test / Generate OAuth JWT Token
 * POST /api/payment/torobpay/oauth/token
 */
router.post('/torobpay/oauth/token', async (req, res) => {
  try {
    const tokenResult = await getTorobpayJwtToken(true);
    const config = await getTorobpayConfig();
    return res.json({
      successful: true,
      success: true,
      isSandbox: tokenResult.isSandbox,
      hasLiveCredentials: config.hasLiveCredentials,
      access_token: tokenResult.accessToken,
      response: {
        access_token: tokenResult.accessToken,
      },
    });
  } catch (error) {
    return res.status(error.status || 403).json({
      successful: false,
      success: false,
      message: error.message,
      error: error.torobpayError || {
        code: 1000,
        message: error.message,
        data: null,
        user_message: error.message,
      },
    });
  }
});

/**
 * 2. Check Merchant & Order Amount Eligibility (Pages 7-9)
 * GET /api/payment/torobpay/eligible?amount={amountInRials} or ?amountToman={amountInTomans}
 */
router.get('/torobpay/eligible', async (req, res) => {
  try {
    const { amount, amountToman, unit } = req.query;

    let amountInRials = 0;
    if (amountToman !== undefined && amountToman !== '') {
      amountInRials = Math.round(Number(amountToman) * 10);
    } else if (amount !== undefined && amount !== '') {
      amountInRials =
        unit === 'toman' ? Math.round(Number(amount) * 10) : Math.round(Number(amount));
    }

    if (!amountInRials || isNaN(amountInRials)) {
      return res.status(400).json({
        successful: false,
        success: false,
        error: {
          code: 1000,
          message: 'no amount found.',
          data: null,
          user_message: 'پارامتر مبلغ (amount) ارسال نشده است.',
        },
      });
    }

    const result = await checkTorobpayEligibility(amountInRials);

    if (!result.successful) {
      return res.status(result.httpStatus || 400).json({
        successful: false,
        success: false,
        eligible: false,
        error: result.error,
        message: result.error?.user_message || result.error?.message,
      });
    }

    const resp = result.response || {};
    return res.json({
      successful: true,
      success: true,
      isSandbox: Boolean(result.isSandbox),
      eligible: Boolean(resp.eligible),
      title_message: resp.title_message || 'پرداخت اقساطی با ترب پی',
      description: resp.description || 'پرداخت اقساطی با ترب پی',
      response: {
        eligible: Boolean(resp.eligible),
        title_message: resp.title_message || 'پرداخت اقساطی با ترب پی',
        description: resp.description || 'پرداخت اقساطی با ترب پی',
      },
    });
  } catch (error) {
    console.error('[TorobPay Eligible Error]:', error);
    return res.status(error.status || 500).json({
      successful: false,
      success: false,
      eligible: false,
      message: error.message || 'خطا در بررسی صلاحیت درگاه خرید اعتباری ترب‌پی.',
      error: error.torobpayError || {
        code: 500,
        message: error.message,
        data: null,
        user_message: error.message,
      },
    });
  }
});

/**
 * 3. Request Payment Token & Create Order (Pages 11-17)
 * POST /api/payment/torobpay/token (also aliased at /torobpay/request)
 */
const handleTorobpayTokenRequest = async (req, res) => {
  try {
    const {
      customer,
      items,
      totalPrice,
      discountAmount = 0,
      shippingFee = 0,
      finalAmount,
      userId,
    } = req.body;

    if (!customer || !items || !items.length || !finalAmount) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: 'اطلاعات سفارش و سبد خرید ناقص است.',
        error: {
          code: 1003,
          message: 'invalid input',
          data: null,
          user_message: 'اطلاعات سفارش و سبد خرید ناقص است.',
        },
      });
    }

    const amountInRials = Math.round(Number(finalAmount) * 10);
    if (
      amountInRials < TOROBPAY_MIN_AMOUNT_RIALS ||
      amountInRials > TOROBPAY_MAX_AMOUNT_RIALS
    ) {
      return res.status(400).json({
        successful: false,
        success: false,
        message:
          'مبلغ سفارش برای پرداخت اقساطی ترب‌پی باید حداقل ۲۰,۰۰۰ تومان (۲۰۰,۰۰۰ ریال) و حداکثر ۱۰۰ میلیون تومان باشد.',
        error: {
          code: 1011,
          message: 'Invalid amount',
          data: null,
          user_message: 'مبلغ کمتر از ۲۰۰٬۰۰۰ یا بیشتر از ۱ میلیارد ریال است.',
        },
      });
    }

    // Validate stock and enrich item categories from Product database
    const enrichedItems = [];
    for (const item of items) {
      const prodId = item.product?._id || item.product || item.productId;
      const qty = Number(item.quantity) || 1;
      let itemCategory = item.category || 'لوازم آرایشی و بهداشتی';
      let itemName = item.nameFa || item.name || 'محصول آرایشی';

      if (prodId) {
        const dbProd = await Product.findById(prodId);
        if (!dbProd) {
          return res.status(400).json({
            successful: false,
            success: false,
            message: `محصول «${itemName}» در سیستم یافت نشد.`,
          });
        }
        const availableStock =
          dbProd.stock !== undefined
            ? dbProd.stock
            : dbProd.stockCount !== undefined
              ? dbProd.stockCount
              : 0;
        if (!dbProd.inStock || availableStock <= 0) {
          return res.status(400).json({
            successful: false,
            success: false,
            message: `محصول «${dbProd.nameFa}» ناموجود است و قابل سفارش نمی‌باشد.`,
          });
        }
        if (qty > availableStock) {
          return res.status(400).json({
            successful: false,
            success: false,
            message: `تعداد درخواستی برای محصول «${dbProd.nameFa}» (${qty} عدد) بیشتر از موجودی انبار (${availableStock} عدد) است.`,
          });
        }
        itemCategory = dbProd.category || itemCategory;
        itemName = dbProd.nameFa || itemName;
      }

      enrichedItems.push({
        ...item,
        nameFa: itemName,
        category: itemCategory,
      });
    }

    // Resolve registered phone number if user is logged in
    let registrationPhone = customer.registrationPhone || customer.phone;
    if (userId) {
      try {
        const dbUser = await User.findById(userId).lean();
        if (dbUser?.phone) {
          registrationPhone = dbUser.phone;
        }
      } catch {}
    }

    const cleanMobile = normalizeMobile(customer.phone);
    const cleanRegPhone = normalizeMobile(registrationPhone || customer.phone);
    const cleanPostalCode = normalizePostalCode(customer.postalCode);
    const cleanProvince = String(customer.province || 'تهران').trim() || 'تهران';
    const cleanCity = String(customer.city || 'تهران').trim() || 'تهران';
    const cleanAddress = String(customer.address || 'تهران').trim() || 'تهران';
    const cleanFullName = String(customer.name || 'مشتری سلورا بیوتی').trim() || 'مشتری سلورا بیوتی';

    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const trackingCode = `BTY-${randomSuffix}`;

    const clientUrl = resolveClientUrl(req);
    // returnURL points to /api/payment/torobpay/callback so HTTP POST redirects from TorobPay work in both Dev (Vite proxy) and Prod
    const returnURL = `${clientUrl}/api/payment/torobpay/callback`;
    const spaCallbackUrl = `${clientUrl}/payment/callback`;

    const newOrder = new Order({
      trackingCode,
      transactionId: trackingCode,
      userId: userId || null,
      paymentMethod: 'درگاه خرید اعتباری ترب‌پی (TorobPay)',
      paymentGateway: 'torobpay',
      torobpayStatus: 'NEW',
      customer: {
        name: cleanFullName,
        phone: cleanMobile,
        registrationPhone: cleanRegPhone,
        email: customer.email || '',
        province: cleanProvince,
        city: cleanCity,
        address: cleanAddress,
        postalCode: cleanPostalCode,
      },
      items: enrichedItems,
      totalPrice,
      discountAmount: discountAmount || 0,
      shippingFee: shippingFee || 0,
      finalAmount,
      paymentStatus: 'pending',
      status: 'pending',
      timeline: [
        {
          status: 'pending',
          title: 'ثبت سفارش و صدور توکن خرید اعتباری ترب‌پی',
          description: 'سفارش با وضعیت NEW ایجاد گردید و خریدار در حال انتقال به درگاه ترب‌پی است.',
          date: new Date(),
        },
      ],
    });

    const cartList = buildTorobpayCartList({
      cartId: trackingCode,
      items: enrichedItems,
      finalAmountToman: finalAmount,
      shippingFeeToman: shippingFee || 0,
      taxAmountToman: 0,
    });

    const discountInRials = Math.round(Number(discountAmount || 0) * 10);

    // Exact TorobPay /api/online/payment/v1/token request body per Pages 13-16
    const torobpayTokenPayload = {
      amount: amountInRials,
      discountAmount: discountInRials,
      externalSourceAmount: 0,
      mobile: cleanMobile,
      paymentMethodTypeDto: 'ONLINE_CREDIT',
      returnURL,
      transactionId: trackingCode,
      cartList,
      address: cleanAddress,
      postalCode: cleanPostalCode,
      customer_full_name: cleanFullName,
      city: cleanCity,
      province: cleanProvince,
      registration_phone_number: cleanRegPhone,
    };

    console.log(
      `[TorobPay Token Request] Initiating CPG payment for order ${trackingCode}, Amount: ${amountInRials} Rials`
    );

    const tokenRes = await requestTorobpayPaymentToken(torobpayTokenPayload, {
      callbackUrl: spaCallbackUrl,
    });

    if (!tokenRes.successful || !tokenRes.response?.paymentToken) {
      return res.status(tokenRes.httpStatus || 400).json({
        successful: false,
        success: false,
        message:
          tokenRes.error?.user_message ||
          tokenRes.error?.translated_message ||
          'خطا در دریافت توکن پرداخت از درگاه ترب‌پی.',
        error: tokenRes.error,
      });
    }

    const { paymentToken, paymentPageUrl } = tokenRes.response;

    newOrder.paymentToken = paymentToken;
    newOrder.authority = paymentToken;
    newOrder.idGet = paymentToken;
    await newOrder.save();

    return res.json({
      successful: true,
      success: true,
      isSandbox: Boolean(tokenRes.isSandbox),
      source: tokenRes.isSandbox ? 'torobpay_sandbox' : 'torobpay_live',
      trackingCode,
      transactionId: trackingCode,
      paymentToken,
      paymentPageUrl,
      paymentUrl: paymentPageUrl,
      response: {
        paymentToken,
        paymentPageUrl,
      },
    });
  } catch (error) {
    console.error('TorobPay token request error:', error);
    return res.status(error.status || 500).json({
      successful: false,
      success: false,
      message: error.message || 'خطا در برقراری ارتباط با درگاه خرید اعتباری ترب‌پی.',
      error: error.torobpayError || {
        code: 500,
        message: error.message,
        data: null,
        user_message: error.message,
      },
    });
  }
};

router.post('/torobpay/token', handleTorobpayTokenRequest);
router.post('/torobpay/request', handleTorobpayTokenRequest);

/**
 * 4. TorobPay ReturnURL Callback Handler (Page 14)
 * Handles POST application/x-www-form-urlencoded (and GET) with transactionId, state (OK/FAILED), amount
 * Redirects to Frontend SPA /payment/callback
 */
const handleTorobpayCallbackRedirect = async (req, res) => {
  const transactionId =
    req.body?.transactionId ||
    req.query?.transactionId ||
    req.body?.transaction_id ||
    req.query?.transaction_id ||
    '';
  const state = req.body?.state || req.query?.state || '';
  const amount = req.body?.amount || req.query?.amount || '';
  const paymentToken =
    req.body?.paymentToken ||
    req.query?.paymentToken ||
    req.body?.payment_token ||
    req.query?.payment_token ||
    '';

  const params = new URLSearchParams();
  params.append('gateway', 'torobpay');
  if (transactionId) params.append('transactionId', String(transactionId));
  if (state) params.append('state', String(state));
  if (amount) params.append('amount', String(amount));
  if (paymentToken) params.append('paymentToken', String(paymentToken));

  return res.redirect(303, `/payment/callback?${params.toString()}`);
};

router.post('/torobpay/callback', handleTorobpayCallbackRedirect);
router.get('/torobpay/callback', handleTorobpayCallbackRedirect);

/**
 * 5. Verify TorobPay Payment (Pages 18-20) + Auto-Settle (Pages 21-22)
 * POST /api/payment/torobpay/verify
 */
router.post('/torobpay/verify', async (req, res) => {
  try {
    const {
      paymentToken,
      transactionId,
      trackingCode,
      orderId,
      state,
      amount,
      autoSettle = true,
    } = req.body;

    const order = await findTorobpayOrder({
      orderId,
      paymentToken,
      transactionId,
      trackingCode,
    });

    if (!order) {
      return res.status(404).json({
        successful: false,
        success: false,
        message: 'سفارشی با این توکن یا شناسه تراکنش ترب‌پی یافت نشد.',
        error: {
          code: 1007,
          message: 'no order',
          data: null,
          user_message: 'سفارشی با این توکن یافت نشد.',
        },
      });
    }

    const tokenToUse = paymentToken || order.paymentToken || order.authority;

    // Step 4 of Page 10: If callback state is explicitly FAILED, call /revert and mark failed
    if (state && String(state).toUpperCase() === 'FAILED') {
      if (tokenToUse && order.paymentStatus !== 'paid') {
        try {
          await revertTorobpayPayment(tokenToUse, order.transactionId || order.trackingCode);
        } catch (revErr) {
          console.warn('[TorobPay Callback Revert Notice]:', revErr.message);
        }
      }

      if (order.paymentStatus !== 'paid') {
        order.paymentStatus = 'failed';
        order.torobpayStatus = 'FAILED';
        order.timeline.push({
          status: 'failed',
          title: 'پرداخت ناموفق در درگاه ترب‌پی',
          description: 'فرآیند پرداخت در درگاه خرید اعتباری ترب‌پی ناموفق بود یا توسط کاربر لغو گردید.',
          date: new Date(),
        });
        await order.save();
      }

      return res.status(400).json({
        successful: false,
        success: false,
        message: 'پرداخت در درگاه خرید اعتباری ترب‌پی انجام نشد یا توسط شما لغو گردید.',
        trackingCode: order.trackingCode,
        transactionId: order.transactionId || order.trackingCode,
        order,
      });
    }

    // Idempotency check if already verified
    if (
      order.paymentStatus === 'paid' &&
      ['ONGOING', 'W_FOR_SETTLE', 'SETTLE', 'PAID', 'UPDATED'].includes(order.torobpayStatus)
    ) {
      // If it was verified (W_FOR_SETTLE) and autoSettle is requested, settle it now
      if (order.torobpayStatus === 'W_FOR_SETTLE' && autoSettle && tokenToUse) {
        const settleRes = await settleTorobpayPayment(
          tokenToUse,
          order.transactionId || order.trackingCode
        );
        if (settleRes.successful) {
          order.torobpayStatus = 'ONGOING';
          order.timeline.push({
            status: 'processing',
            title: 'تایید نهایی خرید اعتباری ترب‌پی (Settle)',
            description: 'سفارش در درگاه ترب‌پی نهایی (Settle -> ONGOING) گردید.',
            date: new Date(),
          });
          await order.save();
        }
      }

      return res.json({
        successful: true,
        success: true,
        alreadyVerified: true,
        message: 'این سفارش قبلاً با موفقیت در درگاه ترب‌پی تایید و نهایی شده است.',
        refId: order.refId || order.transactionId || order.trackingCode,
        trackingCode: order.trackingCode,
        transactionId: order.transactionId || order.trackingCode,
        paymentToken: tokenToUse,
        torobpayStatus: order.torobpayStatus,
        response: {
          transactionId: order.transactionId || order.trackingCode,
        },
        order,
      });
    }

    // Call TorobPay POST /api/online/payment/v1/verify
    console.log(
      `[TorobPay Verify] Verifying order ${order.trackingCode} with paymentToken: ${tokenToUse}`
    );
    const verifyRes = await verifyTorobpayPayment(
      tokenToUse,
      order.transactionId || order.trackingCode
    );

    if (!verifyRes.successful) {
      // Per Page 10 step 4: On verification error, attempt revert
      try {
        await revertTorobpayPayment(tokenToUse, order.transactionId || order.trackingCode);
      } catch {}

      order.paymentStatus = 'failed';
      order.torobpayStatus = 'FAILED';
      order.timeline.push({
        status: 'failed',
        title: 'عدم تایید تراکنش ترب‌پی (Verify Failed)',
        description:
          verifyRes.error?.user_message ||
          'تراکنش در مرحله Verify توسط درگاه ترب‌پی تایید نگردید.',
        date: new Date(),
      });
      await order.save();

      return res.status(verifyRes.httpStatus || 400).json({
        successful: false,
        success: false,
        message:
          verifyRes.error?.user_message ||
          'تراکنش توسط درگاه خرید اعتباری ترب‌پی تایید نگردید.',
        error: verifyRes.error,
        trackingCode: order.trackingCode,
        order,
      });
    }

    const verifiedTxnId =
      verifyRes.response?.transactionId || order.transactionId || order.trackingCode;

    order.paymentStatus = 'paid';
    order.status = 'processing';
    order.torobpayStatus = 'W_FOR_SETTLE';
    order.torobpayPaidAt = order.torobpayPaidAt || new Date();
    order.refId = verifiedTxnId;
    order.transId = verifiedTxnId;
    order.timeline.push({
      status: 'paid',
      title: 'تایید پرداخت درگاه اعتباری ترب‌پی (Verify)',
      description: `پرداخت اعتباری با شناسه تراکنش ${verifiedTxnId} با موفقیت تایید (W_FOR_SETTLE) گردید.`,
      date: new Date(),
    });

    await deductOrderStock(order.items);

    // Step 5 of Page 10 & Page 21: Call /settle to finalize order (W_FOR_SETTLE -> ONGOING)
    if (autoSettle !== false) {
      console.log(`[TorobPay Settle] Settling order ${order.trackingCode}`);
      const settleRes = await settleTorobpayPayment(tokenToUse, verifiedTxnId);
      if (settleRes.successful) {
        order.torobpayStatus = 'ONGOING';
        order.timeline.push({
          status: 'processing',
          title: 'نهایی‌سازی سفارش در ترب‌پی (Settle -> ONGOING)',
          description: 'سفارش در سامانه ترب‌پی به وضعیت نهایی (ONGOING) منتقل شد و آماده ارسال است.',
          date: new Date(),
        });
      } else {
        console.warn(
          `[TorobPay Settle Notice] Order ${order.trackingCode} verified (W_FOR_SETTLE), settle response:`,
          settleRes.error
        );
      }
    }

    await order.save();

    return res.json({
      successful: true,
      success: true,
      isSandbox: Boolean(verifyRes.isSandbox),
      message: 'خرید اعتباری شما از طریق درگاه ترب‌پی با موفقیت تایید و نهایی گردید.',
      refId: verifiedTxnId,
      trackingCode: order.trackingCode,
      transactionId: verifiedTxnId,
      paymentToken: tokenToUse,
      torobpayStatus: order.torobpayStatus,
      response: {
        transactionId: verifiedTxnId,
      },
      order,
    });
  } catch (error) {
    console.error('TorobPay verify error:', error);
    return res.status(error.status || 500).json({
      successful: false,
      success: false,
      message: error.message || 'خطای سرور در تایید تراکنش ترب‌پی.',
    });
  }
});

/**
 * 6. Settle Payment (Pages 21-22)
 * POST /api/payment/torobpay/settle
 */
router.post('/torobpay/settle', async (req, res) => {
  try {
    const { paymentToken, orderId, transactionId, trackingCode } = req.body;
    const order = await findTorobpayOrder({
      orderId,
      paymentToken,
      transactionId,
      trackingCode,
    });

    const tokenToUse = paymentToken || order?.paymentToken || order?.authority;
    if (!tokenToUse) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: 'توکن پرداخت (paymentToken) جهت نهایی‌سازی (Settle) یافت نشد.',
        error: {
          code: 1005,
          message: 'invalid token',
          data: null,
          user_message: 'توکن پرداخت ارسال نشده یا نامعتبر است.',
        },
      });
    }

    const settleRes = await settleTorobpayPayment(
      tokenToUse,
      order?.transactionId || order?.trackingCode
    );

    if (!settleRes.successful) {
      return res.status(settleRes.httpStatus || 400).json({
        successful: false,
        success: false,
        message:
          settleRes.error?.user_message || 'خطا در نهایی‌سازی (Settle) سفارش در درگاه ترب‌پی.',
        error: settleRes.error,
      });
    }

    const settledTxnId =
      settleRes.response?.transactionId || order?.transactionId || order?.trackingCode;

    if (order) {
      order.torobpayStatus = 'ONGOING';
      if (order.paymentStatus !== 'paid') {
        order.paymentStatus = 'paid';
      }
      if (order.status === 'pending') {
        order.status = 'processing';
      }
      order.timeline.push({
        status: 'processing',
        title: 'تایید نهایی سفارش در ترب‌پی (Settle)',
        description: `سفارش با شناسه تراکنش ${settledTxnId} به وضعیت ONGOING منتقل گردید.`,
        date: new Date(),
      });
      await order.save();
    }

    return res.json({
      successful: true,
      success: true,
      isSandbox: Boolean(settleRes.isSandbox),
      message: 'سفارش در درگاه ترب‌پی با موفقیت نهایی (Settle -> ONGOING) شد.',
      response: {
        transactionId: settledTxnId,
      },
      order,
    });
  } catch (error) {
    console.error('TorobPay settle error:', error);
    return res.status(error.status || 500).json({
      successful: false,
      success: false,
      message: error.message || 'خطا در نهایی‌سازی سفارش ترب‌پی.',
    });
  }
});

/**
 * 7. Revert Payment (Pages 24-25)
 * POST /api/payment/torobpay/revert
 * Only allowed in W_FOR_VERIFY state and within 30 minutes of payment.
 */
router.post('/torobpay/revert', async (req, res) => {
  try {
    const { paymentToken, orderId, transactionId, trackingCode } = req.body;
    const order = await findTorobpayOrder({
      orderId,
      paymentToken,
      transactionId,
      trackingCode,
    });

    const tokenToUse = paymentToken || order?.paymentToken || order?.authority;
    if (!tokenToUse) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: 'توکن پرداخت (paymentToken) جهت بازگشت وجه (Revert) یافت نشد.',
        error: {
          code: 1005,
          message: 'invalid token',
          data: null,
          user_message: 'توکن پرداخت ارسال نشده یا نامعتبر است.',
        },
      });
    }

    // Check 30-minute window rule per Page 24-25 (error code 1065: too late for revert)
    if (order?.torobpayPaidAt) {
      const elapsedMinutes = (Date.now() - new Date(order.torobpayPaidAt).getTime()) / (1000 * 60);
      if (elapsedMinutes > 30) {
        return res.status(400).json({
          successful: false,
          success: false,
          message:
            'بیش از ۳۰ دقیقه از زمان پرداخت گذشته است؛ طبق مستندات ترب‌پی، لطفاً از گزینه «لغو سفارش (Cancel)» استفاده کنید.',
          error: {
            code: 1065,
            message: 'too late for revert',
            data: null,
            user_message: 'بیش از ۳۰ دقیقه از زمان پرداخت گذشته است.',
          },
        });
      }
    }

    const revertRes = await revertTorobpayPayment(
      tokenToUse,
      order?.transactionId || order?.trackingCode
    );

    if (!revertRes.successful) {
      return res.status(revertRes.httpStatus || 400).json({
        successful: false,
        success: false,
        message:
          revertRes.error?.user_message || 'خطا در عملیات بازگشت وجه (Revert) درگاه ترب‌پی.',
        error: revertRes.error,
      });
    }

    const revertedTxnId =
      revertRes.response?.transactionId || order?.transactionId || order?.trackingCode;

    if (order) {
      const wasPaid = order.paymentStatus === 'paid';
      order.torobpayStatus = 'CANCELED';
      order.paymentStatus = 'refunded';
      order.status = 'cancelled';
      order.timeline.push({
        status: 'cancelled',
        title: 'لغو اولیه و بازگشت آنی وجه ترب‌پی (Revert)',
        description: `سفارش پیش از تایید نهایی توسط سرویس Revert لغو شد و مبلغ از طریق درگاه به کاربر عودت داده شد (شناسه: ${revertedTxnId}).`,
        date: new Date(),
      });
      await order.save();

      if (wasPaid) {
        await restoreOrderStock(order.items);
      }
    }

    return res.json({
      successful: true,
      success: true,
      isSandbox: Boolean(revertRes.isSandbox),
      message: 'سفارش با موفقیت Revert شد و هزینه کاربر بلافاصله توسط درگاه ترب‌پی عودت داده شد.',
      response: {
        transactionId: revertedTxnId,
      },
      order,
    });
  } catch (error) {
    console.error('TorobPay revert error:', error);
    return res.status(error.status || 500).json({
      successful: false,
      success: false,
      message: error.message || 'خطا در عملیات Revert ترب‌پی.',
    });
  }
});

/**
 * 8. Check Payment Status (Pages 26-28)
 * GET /api/payment/torobpay/status?paymentToken=...
 */
router.get('/torobpay/status', async (req, res) => {
  try {
    const { paymentToken, orderId, transactionId, trackingCode } = req.query;
    const order = await findTorobpayOrder({
      orderId,
      paymentToken,
      transactionId,
      trackingCode,
    });

    const tokenToUse = paymentToken || order?.paymentToken || order?.authority;
    if (!tokenToUse) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: 'پارامتر paymentToken ارسال نشده است.',
        error: {
          code: 1000,
          message: 'no amount found.',
          data: null,
          user_message: 'پارامتر paymentToken ارسال نشده است.',
        },
      });
    }

    const statusRes = await getTorobpayPaymentStatus(tokenToUse, order);

    if (!statusRes.successful) {
      return res.status(statusRes.httpStatus || 400).json({
        successful: false,
        success: false,
        message:
          statusRes.error?.user_message || 'خطا در استعلام وضعیت سفارش از درگاه ترب‌پی.',
        error: statusRes.error,
      });
    }

    const apiStatus = statusRes.response?.status || 'PENDING';
    const statusInfo = TOROBPAY_STATUS_MAP[apiStatus] || {
      apiStatus,
      internalStates: [apiStatus],
      labelFa: apiStatus,
      badgeColor: 'gray',
    };

    // Sync local order torobpayStatus if live status changed
    if (order && !statusRes.isSandbox) {
      if (apiStatus === 'SETTLE' && !['ONGOING', 'PAID', 'UPDATED'].includes(order.torobpayStatus)) {
        order.torobpayStatus = 'ONGOING';
        order.paymentStatus = 'paid';
        await order.save();
      } else if (apiStatus === 'VERIFY' && order.torobpayStatus !== 'W_FOR_SETTLE') {
        order.torobpayStatus = 'W_FOR_SETTLE';
        await order.save();
      } else if (apiStatus === 'REVERT' && !['FAILED', 'CANCELED'].includes(order.torobpayStatus)) {
        order.torobpayStatus = 'CANCELED';
        await order.save();
      }
    }

    return res.json({
      successful: true,
      success: true,
      isSandbox: Boolean(statusRes.isSandbox),
      response: statusRes.response,
      statusInfo,
      order,
    });
  } catch (error) {
    console.error('TorobPay status inquiry error:', error);
    return res.status(error.status || 500).json({
      successful: false,
      success: false,
      message: error.message || 'خطا در استعلام وضعیت پرداخت ترب‌پی.',
    });
  }
});

/**
 * 9. Cancel Order with Refund (Pages 29-30)
 * POST /api/payment/torobpay/cancel
 * Allowed for orders in W_FOR_VERIFY, W_FOR_SETTLE, ONGOING states.
 */
router.post('/torobpay/cancel', async (req, res) => {
  try {
    const { paymentToken, orderId, transactionId, trackingCode } = req.body;
    const order = await findTorobpayOrder({
      orderId,
      paymentToken,
      transactionId,
      trackingCode,
    });

    const tokenToUse = paymentToken || order?.paymentToken || order?.authority;
    if (!tokenToUse) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: 'توکن پرداخت (paymentToken) جهت لغو سفارش یافت نشد.',
        error: {
          code: 1005,
          message: 'invalid token',
          data: null,
          user_message: 'ساختار توکن نادرست یا ناموجود است.',
        },
      });
    }

    // Page 30 rule 1: Only W_FOR_VERIFY, W_FOR_SETTLE, ONGOING (and SETTLE/UPDATED) can be cancelled
    if (
      order?.torobpayStatus &&
      ['FAILED', 'CANCELED', 'REVERT'].includes(order.torobpayStatus)
    ) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: 'این سفارش قبلاً لغو شده است و وضعیت آن اجازه لغو مجدد نمی‌دهد.',
        error: {
          code: 1053,
          message: 'invalid order state',
          data: null,
          user_message: 'وضعیت سفارش اجازه لغو نمی‌دهد.',
        },
      });
    }

    const cancelRes = await cancelTorobpayPayment(
      tokenToUse,
      order?.transactionId || order?.trackingCode
    );

    if (!cancelRes.successful) {
      return res.status(cancelRes.httpStatus || 400).json({
        successful: false,
        success: false,
        message:
          cancelRes.error?.user_message || 'خطا در لغو سفارش و بازپرداخت در درگاه ترب‌پی.',
        error: cancelRes.error,
      });
    }

    const canceledTxnId =
      cancelRes.response?.transactionId || order?.transactionId || order?.trackingCode;

    // Determine refund mechanism per Page 30 logic (< 30 mins SEP Shaparak vs > 30 mins Paya)
    let elapsedMinutes = 0;
    if (order?.torobpayPaidAt || order?.createdAt) {
      const refDate = order.torobpayPaidAt || order.createdAt;
      elapsedMinutes = (Date.now() - new Date(refDate).getTime()) / (1000 * 60);
    }
    const refundMethod =
      elapsedMinutes <= 30
        ? 'بازگشت آنی از طریق سامانه شاپرک (SEP - کمتر از ۳۰ دقیقه)'
        : 'بازگشت مبلغ اقساط پرداخت‌شده از طریق تراکنش پایا (بیش از ۳۰ دقیقه)';

    if (order) {
      const wasPaid = order.paymentStatus === 'paid';
      order.torobpayStatus = 'CANCELED';
      order.paymentStatus = 'refunded';
      order.status = 'cancelled';
      order.timeline.push({
        status: 'cancelled',
        title: 'لغو سفارش و بازپرداخت درگاه ترب‌پی (Cancel)',
        description: `سفارش در درگاه ترب‌پی لغو (CANCELED) گردید. روش عودت وجه: ${refundMethod}.`,
        date: new Date(),
      });
      await order.save();

      if (wasPaid) {
        await restoreOrderStock(order.items);
      }
    }

    return res.json({
      successful: true,
      success: true,
      isSandbox: Boolean(cancelRes.isSandbox),
      refundMethod,
      message: `سفارش با موفقیت در ترب‌پی لغو شد (${refundMethod}).`,
      response: {
        transactionId: canceledTxnId,
      },
      order,
    });
  } catch (error) {
    console.error('TorobPay cancel error:', error);
    return res.status(error.status || 500).json({
      successful: false,
      success: false,
      message: error.message || 'خطا در لغو سفارش ترب‌پی.',
    });
  }
});

/**
 * 10. Update Active Order (Pages 32-35)
 * POST /api/payment/torobpay/update
 * Updates an ONGOING order with a strictly lower total amount and updated cartList.
 */
router.post('/torobpay/update', async (req, res) => {
  try {
    const {
      paymentToken,
      orderId,
      transactionId,
      trackingCode,
      items,
      shippingFee,
      finalAmount,
      address,
      postalCode,
      customer_full_name,
      city,
      province,
      registration_phone_number,
    } = req.body;

    const order = await findTorobpayOrder({
      orderId,
      paymentToken,
      transactionId,
      trackingCode,
    });

    if (!order) {
      return res.status(404).json({
        successful: false,
        success: false,
        message: 'سفارشی با این توکن یافت نشد.',
        error: {
          code: 1007,
          message: 'no order',
          data: null,
          user_message: 'سفارشی با این توکن یافت نشد.',
        },
      });
    }

    const tokenToUse = paymentToken || order.paymentToken || order.authority;

    // Rule 1 (Page 35): Only ONGOING orders can be updated
    if (!['ONGOING', 'SETTLE', 'UPDATED'].includes(order.torobpayStatus)) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: 'فقط سفارش‌های نهایی‌شده با وضعیت ONGOING در ترب‌پی قابل ویرایش و به‌روزرسانی هستند.',
        error: {
          code: 1053,
          message: 'invalid order state',
          data: null,
          user_message: 'فقط سفارش‌های با وضعیت ONGOING قابل‌تغییرند.',
        },
      });
    }

    // Rule 2 (Page 32 & 35): Orders with discount codes cannot be updated (Code 1016)
    if (Number(order.discountAmount || 0) > 0) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: 'طبق قوانین ترب‌پی، سفارش‌های دارای کد تخفیف اجازه ویرایش (Update) ندارند.',
        error: {
          code: 1016,
          message: 'orders with discounts cannot be updated',
          data: null,
          user_message: 'سفارش‌های دارای کد تخفیف اجازه ویرایش ندارند.',
        },
      });
    }

    const updatedItems = Array.isArray(items) && items.length > 0 ? items : order.items;
    const updatedShippingToman =
      shippingFee !== undefined ? Number(shippingFee) : Number(order.shippingFee || 0);
    const calculatedItemsTotalToman = updatedItems.reduce(
      (sum, it) => sum + Number(it.price || 0) * Math.max(1, Number(it.quantity || 1)),
      0
    );
    const newFinalAmountToman =
      finalAmount !== undefined
        ? Number(finalAmount)
        : calculatedItemsTotalToman + updatedShippingToman;

    // Rule 3 (Page 32): New amount MUST be strictly less than previous amount
    if (newFinalAmountToman >= Number(order.finalAmount)) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: `مبلغ جدید سفارش (${newFinalAmountToman.toLocaleString('fa-IR')} تومان) باید حتماً کمتر از مبلغ قبلی (${Number(order.finalAmount).toLocaleString('fa-IR')} تومان) باشد.`,
        error: {
          code: 1003,
          message: 'invalid input: new amount must be less than previous amount',
          data: null,
          user_message: 'مبلغ جدید سبد خرید باید کمتر از مبلغ قبلی سفارش باشد.',
        },
      });
    }

    const newAmountInRials = Math.round(newFinalAmountToman * 10);
    if (newAmountInRials < TOROBPAY_MIN_AMOUNT_RIALS) {
      return res.status(400).json({
        successful: false,
        success: false,
        message: 'مبلغ جدید سفارش نمی‌تواند کمتر از حداقل مجاز ترب‌پی (۲۰,۰۰۰ تومان / ۲۰۰,۰۰۰ ریال) باشد.',
        error: {
          code: 1011,
          message: 'Invalid amount',
          data: null,
          user_message: 'مبلغ کمتر از ۲۰۰٬۰۰۰ ریال است.',
        },
      });
    }

    const cartList = buildTorobpayCartList({
      cartId: order.trackingCode,
      items: updatedItems,
      finalAmountToman: newFinalAmountToman,
      shippingFeeToman: updatedShippingToman,
      taxAmountToman: 0,
    });

    const updatePayload = {
      paymentToken: String(tokenToUse),
      amount: newAmountInRials,
      discountAmount: 0,
      externalSourceAmount: 0,
      paymentMethodTypeDto: 'ONLINE_CREDIT',
      cartList,
      address: address || order.customer?.address || 'تهران',
      postalCode: normalizePostalCode(postalCode || order.customer?.postalCode),
      customer_full_name: customer_full_name || order.customer?.name || 'مشتری سلورا بیوتی',
      city: city || order.customer?.city || 'تهران',
      province: province || order.customer?.province || 'تهران',
      registration_phone_number: normalizeMobile(
        registration_phone_number || order.customer?.registrationPhone || order.customer?.phone
      ),
    };

    const updateRes = await updateTorobpayOrder(
      updatePayload,
      order.transactionId || order.trackingCode
    );

    if (!updateRes.successful) {
      return res.status(updateRes.httpStatus || 400).json({
        successful: false,
        success: false,
        message:
          updateRes.error?.user_message || 'خطا در به‌روزرسانی سفارش فعال در درگاه ترب‌پی.',
        error: updateRes.error,
      });
    }

    const prevAmount = order.finalAmount;
    order.items = updatedItems;
    order.totalPrice = calculatedItemsTotalToman;
    order.shippingFee = updatedShippingToman;
    order.finalAmount = newFinalAmountToman;
    order.torobpayStatus = 'UPDATED';
    order.timeline.push({
      status: order.status,
      title: 'به‌روزرسانی سفارش فعال در ترب‌پی (Update)',
      description: `مبلغ کل سفارش از ${Number(prevAmount).toLocaleString('fa-IR')} تومان به ${newFinalAmountToman.toLocaleString('fa-IR')} تومان کاهش یافت و مابه‌التفاوت اقساط در ترب‌پی محاسبه گردید.`,
      date: new Date(),
    });
    await order.save();

    return res.json({
      successful: true,
      success: true,
      isSandbox: Boolean(updateRes.isSandbox),
      message:
        'سفارش فعال در ترب‌پی با موفقیت به‌روزرسانی شد و مابه‌التفاوت اقساط به کاربر بازگردانده می‌شود.',
      response: {
        transactionId:
          updateRes.response?.transactionId || order.transactionId || order.trackingCode,
      },
      order,
    });
  } catch (error) {
    console.error('TorobPay update order error:', error);
    return res.status(error.status || 500).json({
      successful: false,
      success: false,
      message: error.message || 'خطا در به‌روزرسانی سفارش ترب‌پی.',
    });
  }
});

// =============================================================
// PART C: TOROBPAY OFFICIAL PATH ALIASES (/api/online/...) & GENERIC ALIASES
// =============================================================
router.post('/v1/oauth/token', (req, res) =>
  router.handle({ ...req, url: '/torobpay/oauth/token' }, res)
);
router.get('/offer/v1/eligible', (req, res) =>
  router.handle({ ...req, url: '/torobpay/eligible' }, res)
);
router.post('/payment/v1/token', handleTorobpayTokenRequest);
router.post('/payment/v1/verify', (req, res) =>
  router.handle({ ...req, url: '/torobpay/verify' }, res)
);
router.post('/payment/v1/settle', (req, res) =>
  router.handle({ ...req, url: '/torobpay/settle' }, res)
);
router.post('/payment/v1/revert', (req, res) =>
  router.handle({ ...req, url: '/torobpay/revert' }, res)
);
router.get('/payment/v1/status', (req, res) =>
  router.handle({ ...req, url: '/torobpay/status' }, res)
);
router.post('/payment/v1/cancel', (req, res) =>
  router.handle({ ...req, url: '/torobpay/cancel' }, res)
);
router.post('/payment/v1/update', (req, res) =>
  router.handle({ ...req, url: '/torobpay/update' }, res)
);

router.post('/request', async (req, res) => {
  const gateway = req.body?.paymentGateway || process.env.DEFAULT_PAYMENT_GATEWAY || 'bitpay';
  if (gateway === 'torobpay') {
    return handleTorobpayTokenRequest(req, res);
  }
  return router.handle({ ...req, url: '/bitpay/request' }, res);
});

router.post('/verify', async (req, res) => {
  const gateway = req.body?.paymentGateway || req.body?.gateway;
  if (gateway === 'torobpay' || req.body?.paymentToken || req.body?.transactionId) {
    return router.handle({ ...req, url: '/torobpay/verify' }, res);
  }
  return router.handle({ ...req, url: '/bitpay/verify' }, res);
});

export default router;
