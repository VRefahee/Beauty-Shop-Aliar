import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCartStore, getProductMaxStock } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatPrice, toPersianDigits } from '../utils/formatters';
import SEO from '../components/common/SEO';
import {
  validateCoupon,
  requestBitpayPayment,
  checkTorobpayEligibility,
  requestTorobpayPayment,
  inquirePostalCode,
} from '../services/api';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Ticket,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Loader2,
  CreditCard,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Search,
  CalendarClock,
} from 'lucide-react';

export default function CartPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    items,
    updateQuantity,
    removeFromCart,
    clearCart,
    coupon,
    applyCoupon,
    removeCoupon,
    getSubtotal,
    getDiscountAmount,
    getShippingFee,
    getFinalTotal,
    shippingFee,
    freeShippingThreshold,
    fetchShippingConfig,
  } = useCartStore();

  useEffect(() => {
    fetchShippingConfig();
  }, [fetchShippingConfig]);

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerProvince, setCustomerProvince] = useState(user?.province || 'تهران');
  const [customerCity, setCustomerCity] = useState(user?.city || 'تهران');
  const [customerPostalCode, setCustomerPostalCode] = useState(user?.postalCode || '');
  const [customerAddress, setCustomerAddress] = useState(user?.address || '');
  const [inquiringPostal, setInquiringPostal] = useState(false);
  const [postalFeedback, setPostalFeedback] = useState('');

  // Sync user profile defaults if user logs in
  useEffect(() => {
    if (user) {
      if (!customerName && user.name) setCustomerName(user.name);
      if (!customerPhone && user.phone) setCustomerPhone(user.phone);
      if (user.province) setCustomerProvince(user.province);
      if (user.city) setCustomerCity(user.city);
      if (!customerPostalCode && user.postalCode) setCustomerPostalCode(user.postalCode);
      if (!customerAddress && user.address) setCustomerAddress(user.address);
    }
  }, [user]);

  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  // Payment Gateway Selection ('bitpay' | 'torobpay')
  const [selectedGateway, setSelectedGateway] = useState('bitpay');
  const [torobpayEligibility, setTorobpayEligibility] = useState({
    loading: false,
    eligible: false,
    title_message: 'پرداخت اقساطی با ترب پی',
    description: 'دریافت اعتبار و خرید در ۴ قسط بدون کارمزد',
    isSandbox: false,
  });

  const subtotal = getSubtotal();
  const discount = getDiscountAmount();
  const shipping = getShippingFee();
  const finalTotal = getFinalTotal();

  // Check TorobPay Merchant & Amount Eligibility whenever user enters checkout or finalTotal changes (Pages 7-9)
  useEffect(() => {
    let isMounted = true;
    if (!items.length || finalTotal <= 0) {
      setTorobpayEligibility((prev) => ({ ...prev, eligible: false, loading: false }));
      return;
    }

    const verifyEligibility = async () => {
      setTorobpayEligibility((prev) => ({ ...prev, loading: true }));
      try {
        const res = await checkTorobpayEligibility(finalTotal);
        if (!isMounted) return;
        const isEligible = Boolean(res?.eligible ?? res?.response?.eligible);
        setTorobpayEligibility({
          loading: false,
          eligible: isEligible,
          title_message:
            res?.title_message ||
            res?.response?.title_message ||
            'پرداخت اقساطی با ترب پی',
          description:
            res?.description ||
            res?.response?.description ||
            'دریافت اعتبار و خرید در ۴ قسط',
          isSandbox: Boolean(res?.isSandbox),
        });
        if (!isEligible && selectedGateway === 'torobpay') {
          setSelectedGateway('bitpay');
        }
      } catch {
        if (!isMounted) return;
        setTorobpayEligibility((prev) => ({
          ...prev,
          loading: false,
          eligible: false,
        }));
        if (selectedGateway === 'torobpay') {
          setSelectedGateway('bitpay');
        }
      }
    };

    verifyEligibility();
    return () => {
      isMounted = false;
    };
  }, [finalTotal, items.length]);

  const hasOutOfStockItem = items.some((item) => {
    const maxStock = getProductMaxStock(item.product);
    return maxStock <= 0;
  });

  const hasExceededStockItem = items.some((item) => {
    const maxStock = getProductMaxStock(item.product);
    return maxStock > 0 && item.quantity > maxStock;
  });

  const handlePostalInquiry = async () => {
    const cleanCode = (customerPostalCode || '')
      .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/\D/g, '')
      .trim();
    if (cleanCode.length !== 10) {
      alert('لطفاً یک کد پستی ۱۰ رقمی معتبر وارد نمایید.');
      return;
    }

    setInquiringPostal(true);
    setPostalFeedback('');
    try {
      const res = await inquirePostalCode(cleanCode);
      if (res.success && res.data) {
        setCustomerPostalCode(cleanCode);
        if (res.data.province) setCustomerProvince(res.data.province);
        if (res.data.city) setCustomerCity(res.data.city);
        if (res.data.address) setCustomerAddress(res.data.address);
        setPostalFeedback(`استان ${res.data.province}، شهر ${res.data.city} با موفقیت استعلام شد.`);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'خطا در استعلام کد پستی.');
    } finally {
      setInquiringPostal(false);
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    setValidatingCoupon(true);
    setCouponError('');
    setCouponSuccess('');

    try {
      const res = await validateCoupon(couponCode);
      if (res.success) {
        applyCoupon(res.coupon);
        setCouponSuccess(`کد تخفیف «${couponCode}» با موفقیت اعمال شد!`);
      }
    } catch (err) {
      setCouponError(err.response?.data?.message || 'کد تخفیف معتبر نیست.');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleCheckout = async () => {
    // 1. Stock validation before checkout
    for (const item of items) {
      const maxStock = getProductMaxStock(item.product);
      if (maxStock <= 0) {
        alert(
          `کالای «${item.product.nameFa}» در حال حاضر ناموجود است. لطفاً آن را از سبد خرید حذف کنید.`
        );
        return;
      }
      if (item.quantity > maxStock) {
        alert(
          `تعداد درخواستی برای «${item.product.nameFa}» (${toPersianDigits(
            item.quantity
          )} عدد) بیشتر از موجودی انبار (${toPersianDigits(
            maxStock
          )} عدد) است. لطفاً تعداد آن را اصلاح کنید.`
        );
        return;
      }
    }

    const finalName = (customerName || user?.name || '').trim();
    const finalPhone = (customerPhone || user?.phone || '')
      .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .trim();
    const finalProvince = (customerProvince || user?.province || 'تهران').trim();
    const finalCity = (customerCity || user?.city || 'تهران').trim();
    const finalPostalCode = (customerPostalCode || user?.postalCode || '')
      .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/\D/g, '')
      .trim();
    const finalAddr = (customerAddress || user?.address || '').trim();

    if (!finalName) {
      alert('لطفاً نام و نام خانوادگی تحویل‌گیرنده را وارد نمایید.');
      return;
    }
    if (!finalPhone || finalPhone.length < 10) {
      alert('لطفاً شماره موبایل معتبر وارد نمایید.');
      return;
    }
    if (!finalAddr) {
      alert('لطفاً نشانی دقیق پستی تحویل سفارش را وارد نمایید.');
      return;
    }
    if (selectedGateway === 'torobpay') {
      if (!finalProvince || !finalCity) {
        alert('برای خرید اعتباری ترب‌پی، وارد کردن استان و شهر الزامی است.');
        return;
      }
      if (!finalPostalCode || finalPostalCode.length !== 10) {
        alert('برای خرید اعتباری ترب‌پی، وارد کردن کد پستی ۱۰ رقمی الزامی است.');
        return;
      }
    }

    setCheckingOut(true);
    try {
      const orderPayload = {
        userId: user?._id || null,
        paymentGateway: selectedGateway,
        customer: {
          name: finalName,
          phone: finalPhone,
          registrationPhone: user?.phone || finalPhone,
          email: user?.email || undefined,
          province: finalProvince || 'تهران',
          city: finalCity || 'تهران',
          postalCode: finalPostalCode || '1111111111',
          address: finalAddr,
        },
        items: items.map((i) => ({
          product: i.product._id,
          nameFa: i.product.nameFa,
          nameEn: i.product.nameEn,
          category: i.product.category || 'لوازم آرایشی و بهداشتی',
          image: i.product.images?.[0],
          price: i.product.salePrice || i.product.price,
          quantity: i.quantity,
        })),
        totalPrice: subtotal,
        discountAmount: discount,
        shippingFee: shipping,
        finalAmount: finalTotal,
      };

      if (selectedGateway === 'torobpay') {
        const res = await requestTorobpayPayment(orderPayload);
        const redirectTarget =
          res?.paymentPageUrl || res?.paymentUrl || res?.response?.paymentPageUrl;
        if ((res.success || res.successful) && redirectTarget) {
          window.location.href = redirectTarget;
        } else {
          alert(
            res?.message ||
              res?.error?.user_message ||
              'خطا در اتصال به درگاه خرید اعتباری ترب‌پی.'
          );
        }
      } else {
        const res = await requestBitpayPayment(orderPayload);
        if (res.success && res.paymentUrl) {
          window.location.href = res.paymentUrl;
        } else {
          alert(res.message || 'خطا در اتصال به درگاه پرداخت بیت‌پی.');
        }
      }
    } catch (err) {
      console.error(err);
      alert(
        err.response?.data?.message ||
          err.response?.data?.error?.user_message ||
          'خطا در ثبت سفارش و اتصال به درگاه.'
      );
    } finally {
      setCheckingOut(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 sm:p-12 bg-white rounded-3xl text-center shadow-card border border-beauty-border-dim/40">
        <SEO title="سبد خرید" noIndex={true} />
        <div className="w-16 h-16 rounded-full bg-pink-50 text-beauty-primary mx-auto flex items-center justify-center mb-4">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-beauty-charcoal mb-2">سبد خرید شما خالی است!</h2>
        <p className="text-xs sm:text-sm text-beauty-gray mb-6">
          می‌توانید برای مشاهده محصولات و پیشنهادهای ویژه به فروشگاه بیوتی‌شاپ مراجعه کنید.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 bg-beauty-primary hover:bg-beauty-primary-dark text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-btn shadow-glow-primary transition-all"
        >
          <span>مشاهده محصولات فروشگاه</span>
          <ArrowLeft className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const installmentAmount = Math.round(finalTotal / 4);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <SEO title="سبد خرید" noIndex={true} />
      <h1 className="text-2xl sm:text-3xl font-black text-beauty-charcoal mb-8">
        سبد خرید شما ({toPersianDigits(items.length)} قلم کالا)
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items List (Left/Center) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-beauty-border-dim/40 shadow-card divide-y divide-gray-100">
            {items.map((item) => {
              const p = item.product;
              const unitPrice = p.salePrice || p.price;
              const maxStock = getProductMaxStock(p);
              const isOutOfStock = maxStock <= 0;
              const isExceeded = maxStock > 0 && item.quantity > maxStock;

              return (
                <div
                  key={p._id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row items-center gap-4"
                >
                  <Link
                    to={`/product/${p.slug}`}
                    className="relative w-24 h-24 rounded-2xl bg-beauty-bg/50 p-2 shrink-0 overflow-hidden"
                  >
                    <img
                      src={p.images?.[0]}
                      alt={p.nameFa}
                      className={`w-full h-full object-contain mix-blend-multiply ${
                        isOutOfStock ? 'grayscale-[45%] opacity-70' : ''
                      }`}
                    />
                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-white/45 backdrop-blur-[1px] flex items-center justify-center rounded-2xl z-10 pointer-events-none">
                        <span className="bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">
                          ناموجود
                        </span>
                      </div>
                    )}
                  </Link>

                  <div className="flex-1 text-center sm:text-right">
                    <span className="text-[10px] text-beauty-primary font-bold">{p.brand}</span>
                    <Link to={`/product/${p.slug}`}>
                      <h3 className="text-sm font-bold text-beauty-charcoal hover:text-beauty-primary line-clamp-1">
                        {p.nameFa}
                      </h3>
                    </Link>
                    <p
                      className="font-satoshi text-xs text-beauty-gray line-clamp-1"
                      dir="ltr"
                    >
                      {p.nameEn}
                    </p>

                    {isOutOfStock ? (
                      <span className="inline-block text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-lg mt-1">
                        ناموجود در انبار (لطفاً حذف کنید)
                      </span>
                    ) : isExceeded ? (
                      <span className="inline-block text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-lg mt-1">
                        ⚠️ حداکثر موجودی {toPersianDigits(maxStock)} عدد است
                      </span>
                    ) : maxStock <= 5 ? (
                      <span className="inline-block text-[10px] text-amber-600 font-medium mt-1">
                        تنها {toPersianDigits(maxStock)} عدد در انبار باقی مانده است
                      </span>
                    ) : null}

                    <div className="text-xs font-black text-beauty-primary mt-2 sm:hidden">
                      {formatPrice(unitPrice)}
                    </div>
                  </div>

                  {/* Quantity Counter */}
                  <div className="flex items-center border border-gray-200 rounded-xl bg-beauty-bg p-1">
                    <button
                      disabled={isOutOfStock || item.quantity >= maxStock}
                      onClick={() => {
                        const res = updateQuantity(p._id, item.quantity + 1);
                        if (res && res.success === false) {
                          alert(res.message);
                        }
                      }}
                      className={`w-7 h-7 rounded-lg bg-white text-beauty-charcoal flex items-center justify-center font-bold ${
                        isOutOfStock || item.quantity >= maxStock
                          ? 'opacity-35 cursor-not-allowed'
                          : 'hover:bg-pink-50'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold">
                      {toPersianDigits(item.quantity)}
                    </span>
                    <button
                      onClick={() => updateQuantity(p._id, item.quantity - 1)}
                      className="w-7 h-7 rounded-lg bg-white text-beauty-charcoal hover:bg-pink-50 flex items-center justify-center font-bold"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Total Item Price */}
                  <div className="hidden sm:block text-left min-w-[120px]">
                    <div className="text-sm font-black text-beauty-charcoal">
                      {formatPrice(unitPrice * item.quantity)}
                    </div>
                    {item.quantity > 1 && (
                      <div className="text-[10px] text-gray-400">
                        هر عدد: {formatPrice(unitPrice)}
                      </div>
                    )}
                  </div>

                  {/* Delete Button */}
                  <button
                    onClick={() => removeFromCart(p._id)}
                    className="p-2 text-gray-400 hover:text-red-500 rounded-xl hover:bg-red-50 transition-colors"
                    title="حذف از سبد"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Coupon Code Box */}
          <div className="bg-white rounded-3xl p-6 border border-beauty-border-dim/40 shadow-card">
            <div className="flex items-center gap-2 font-bold text-sm text-beauty-charcoal mb-3">
              <Ticket className="w-4 h-4 text-beauty-primary" />
              <span>کد تخفیف دارید؟</span>
            </div>

            {coupon ? (
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold">{coupon.description}</span>
                </div>
                <button
                  onClick={removeCoupon}
                  className="text-red-500 hover:underline font-bold"
                >
                  حذف کوپن
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="مثلاً BEAUTY20 یا FREESHIP"
                  className="flex-1 bg-beauty-bg border border-gray-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-beauty-primary uppercase"
                />
                <button
                  type="submit"
                  disabled={validatingCoupon}
                  className="bg-beauty-charcoal hover:bg-black text-white text-xs font-bold px-5 py-2 rounded-xl transition-colors shrink-0"
                >
                  {validatingCoupon ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'اعمال تخفیف'
                  )}
                </button>
              </form>
            )}

            {couponError && (
              <div className="mt-2 text-xs text-red-500 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{couponError}</span>
              </div>
            )}
            {couponSuccess && (
              <div className="mt-2 text-xs text-emerald-600 flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{couponSuccess}</span>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary Checkout Card (Right) */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-beauty-border-dim/40 shadow-card space-y-4">
            <h3 className="font-black text-base text-beauty-charcoal pb-3 border-b border-gray-100">
              خلاصه و پیش‌فاکتور سفارش
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-gray-500">
                <span>مجموع اقلام:</span>
                <span className="font-bold text-beauty-charcoal">{formatPrice(subtotal)}</span>
              </div>

              {discount > 0 && (
                <div className="flex items-center justify-between text-beauty-primary font-bold">
                  <span>تخفیف اعمال‌شده:</span>
                  <span>- {formatPrice(discount)}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-gray-500">
                <span>هزینه ارسال پستی:</span>
                <span className="font-bold">
                  {shipping === 0 ? (
                    <span className="text-beauty-secondary-dark font-bold">رایگان</span>
                  ) : (
                    formatPrice(shipping)
                  )}
                </span>
              </div>

              {subtotal < (freeShippingThreshold || 1500000) && shipping > 0 && (
                <p className="text-[11px] text-gray-400 bg-pink-50 p-2.5 rounded-xl">
                  💡 با خرید بالای{' '}
                  {new Intl.NumberFormat('fa-IR').format(freeShippingThreshold || 1500000)} تومان
                  ارسال برای شما کاملاً رایگان خواهد بود!
                </p>
              )}
            </div>

            {/* Customer Delivery Info (Includes required TorobPay fields: full_name, mobile, province, city, postalCode, address) */}
            <div className="pt-3 border-t border-gray-100 space-y-2.5">
              <span className="block font-bold text-xs text-beauty-charcoal">
                اطلاعات تحویل‌گیرنده سفارش:
              </span>
              <div>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="نام و نام خانوادگی تحویل‌گیرنده *"
                  className="w-full bg-beauty-bg border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-beauty-primary"
                  required
                />
              </div>
              <div>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="شماره موبایل (مثال: 09123456789) *"
                  maxLength={11}
                  className="w-full bg-beauty-bg border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-beauty-primary text-left dir-ltr font-mono"
                  required
                />
              </div>

              {/* Postal Code with Auto-Inquiry */}
              <div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={customerPostalCode}
                    onChange={(e) => setCustomerPostalCode(e.target.value)}
                    placeholder="کد پستی ۱۰ رقمی *"
                    dir="ltr"
                    className="flex-1 min-w-0 bg-beauty-bg border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 focus:outline-none focus:border-beauty-primary text-left placeholder:text-right font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={handlePostalInquiry}
                    disabled={inquiringPostal}
                    className="shrink-0 px-3 py-2 bg-[#EA3788] hover:bg-beauty-primary-dark text-white text-[11px] font-bold rounded-xl transition-colors flex items-center gap-1 shadow-xs disabled:opacity-50"
                    title="استعلام خودکار استان، شهر و آدرس با کدپستی"
                  >
                    {inquiringPostal ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>استعلام کدپستی</span>
                  </button>
                </div>
                {postalFeedback && (
                  <span className="text-[10px] text-emerald-600 font-bold mt-1 block">
                    ✓ {postalFeedback}
                  </span>
                )}
              </div>

              {/* Province & City */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="text"
                    value={customerProvince}
                    onChange={(e) => setCustomerProvince(e.target.value)}
                    placeholder="استان (مثال: تهران) *"
                    className="w-full bg-beauty-bg border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-beauty-primary"
                    required
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={customerCity}
                    onChange={(e) => setCustomerCity(e.target.value)}
                    placeholder="شهر (مثال: تهران) *"
                    className="w-full bg-beauty-bg border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-beauty-primary"
                    required
                  />
                </div>
              </div>

              <div>
                <textarea
                  rows={2}
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="نشانی دقیق پستی تحویل سفارش *"
                  className="w-full bg-beauty-bg border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-beauty-primary resize-none"
                  required
                />
              </div>
            </div>

            {/* Payment Gateway Selection (BitPay + TorobPay CPG) */}
            <div className="pt-3 border-t border-gray-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="block font-bold text-xs text-beauty-charcoal">
                  انتخاب درگاه پرداخت:
                </span>
                {torobpayEligibility.loading && (
                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>بررسی صلاحیت خرید اعتباری...</span>
                  </span>
                )}
              </div>

              {/* Option 1: BitPay Shaparak Online Gateway */}
              <div
                onClick={() => setSelectedGateway('bitpay')}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                  selectedGateway === 'bitpay'
                    ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-400 shadow-xs'
                    : 'bg-gray-50/70 border-gray-200 hover:border-blue-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm tracking-wider">
                    BP
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                      <span>درگاه پرداخت شاپرک (بیت‌پی)</span>
                      <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">
                        نقدی / شتاب
                      </span>
                    </div>
                    <div className="text-[10px] text-gray-500 mt-0.5">
                      پرداخت آنلاین با تمامی کارت‌های بانکی عضو شبکه شاپرک
                    </div>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border-4 shrink-0 ${
                    selectedGateway === 'bitpay'
                      ? 'border-[#EA3788] bg-white'
                      : 'border-gray-300 bg-white'
                  }`}
                />
              </div>

              {/* Option 2: TorobPay Credit Payment Gateway (Rendered ONLY when eligible === true per Page 7-9) */}
              {torobpayEligibility.eligible && (
                <div
                  onClick={() => setSelectedGateway('torobpay')}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all space-y-2.5 ${
                    selectedGateway === 'torobpay'
                      ? 'bg-gradient-to-r from-emerald-50 via-green-50 to-teal-50 border-emerald-500 shadow-sm'
                      : 'bg-gray-50/70 border-gray-200 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-black text-[11px] flex flex-col items-center justify-center shrink-0 shadow-sm leading-tight">
                        <span>TPay</span>
                        <span className="text-[8px] font-normal opacity-90">ترب‌پی</span>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-gray-800 flex items-center gap-1.5 flex-wrap">
                          <span>{torobpayEligibility.title_message}</span>
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                            ۴ قسط بدون کارمزد
                          </span>
                        </div>
                        <div className="text-[10px] text-gray-600 mt-0.5">
                          {torobpayEligibility.description}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border-4 shrink-0 ${
                        selectedGateway === 'torobpay'
                          ? 'border-emerald-600 bg-white'
                          : 'border-gray-300 bg-white'
                      }`}
                    />
                  </div>

                  {/* 4-Installment Breakdown Preview when selected (Matches Page 11-12 of TorobPay Docs) */}
                  {selectedGateway === 'torobpay' && (
                    <div className="pt-2.5 border-t border-emerald-200/70 text-[11px] space-y-1.5">
                      <div className="flex items-center justify-between text-emerald-900 font-bold">
                        <span className="flex items-center gap-1">
                          <CalendarClock className="w-3.5 h-3.5 text-emerald-600" />
                          <span>قسط اول (پرداخت امروز):</span>
                        </span>
                        <span className="font-black text-emerald-700">
                          {formatPrice(installmentAmount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-gray-600">
                        <span>۳ قسط بعدی (ماهانه):</span>
                        <span className="font-bold">
                          هر قسط {formatPrice(installmentAmount)}
                        </span>
                      </div>
                      <div className="text-[10px] text-emerald-700 font-medium pt-0.5">
                        ✓ بدون نیاز به ضامن و چک • بدون سود و کارمزد
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
              <span className="font-bold text-sm text-beauty-charcoal">
                مبلغ نهایی قابل پرداخت:
              </span>
              <span className="font-black text-lg text-beauty-primary">
                {formatPrice(finalTotal)}
              </span>
            </div>

            {hasOutOfStockItem && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold text-center flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>
                  برخی از اقلام سبد خرید ناموجود شده‌اند. لطفاً پیش از ادامه آن‌ها را حذف کنید.
                </span>
              </div>
            )}
            {hasExceededStockItem && !hasOutOfStockItem && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-xs font-bold text-center flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>
                  تعداد برخی از اقلام بیشتر از موجودی انبار است. لطفاً تعداد آن‌ها را اصلاح کنید.
                </span>
              </div>
            )}

            <button
              onClick={handleCheckout}
              disabled={checkingOut || hasOutOfStockItem || hasExceededStockItem}
              className={`w-full font-bold py-3.5 rounded-btn shadow-glow-primary transition-all flex items-center justify-center gap-2 ${
                checkingOut || hasOutOfStockItem || hasExceededStockItem
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none'
                  : selectedGateway === 'torobpay'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white hover:scale-[1.02]'
                    : 'bg-gradient-to-r from-[#EA3788] to-purple-600 hover:opacity-95 text-white hover:scale-[1.02]'
              }`}
            >
              {checkingOut ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>
                    {selectedGateway === 'torobpay'
                      ? 'در حال انتقال به درگاه خرید اعتباری ترب‌پی...'
                      : 'در حال اتصال به درگاه شاپرک...'}
                  </span>
                </>
              ) : selectedGateway === 'torobpay' ? (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>پرداخت اقساطی با درگاه ترب‌پی (۴ قسط)</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>پرداخت آنلاین با درگاه بانکی شاپرک</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
