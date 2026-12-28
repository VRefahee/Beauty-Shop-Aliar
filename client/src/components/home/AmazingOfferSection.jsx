import React from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import 'swiper/css';
import { useCartStore } from '../../store/useCartStore';
import { formatNumber, toPersianDigits } from '../../utils/formatters';
import { ShoppingBag, Check } from 'lucide-react';

export default function AmazingOfferSection({ products = [] }) {
  const addItem = useCartStore((state) => state.addItem);
  const [addedId, setAddedId] = React.useState(null);

  // Dynamic countdown timer
  const [timeLeft, setTimeLeft] = React.useState({
    days: 2,
    hours: 14,
    minutes: 45,
    seconds: 30,
  });

  React.useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: 59, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        if (prev.days > 0) return { ...prev, days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // If no products available for amazing offers, do not render section
  if (!products || products.length === 0) {
    return null;
  }

  const displayProducts = products;

  const pad = (n) => String(n).padStart(2, '0');

  const handleAddToCart = (e, prod) => {
    e.preventDefault();
    const res = addItem(prod, 1);
    if (res && res.success === false) {
      alert(res.message);
      return;
    }
    setAddedId(prod._id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="my-8 sm:my-12">
      <section className="amazing-offer-section bg-beauty-primary rounded-3xl p-4 sm:p-7 shadow-lg relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
          
          {/* Header & Countdown Box */}
          <div className="lg:col-span-4 bg-white rounded-2xl p-5 sm:p-6 flex flex-col justify-between items-center text-center shadow-sm">
            <div className="w-20 h-20 sm:w-28 sm:h-28 mb-3 flex items-center justify-center">
              <img
                src="/demo-assets/amazing.png"
                alt="پیشنهاد ویژه"
                className="max-h-full object-contain drop-shadow-sm"
              />
            </div>

            <div className="w-full">
              <b className="block text-base sm:text-lg font-black text-beauty-charcoal mb-1">
                پیشنهاد شگفت‌انگیز
              </b>
              <span className="block text-xs text-beauty-gray mb-4">
                منتخب محبوب‌ترین محصولات با ارسال سریع
              </span>

              {/* Countdown Timer */}
              <div className="pt-2 border-t border-gray-100">
                <span className="block text-[11px] font-bold text-gray-500 mb-2">زمان باقی‌مانده:</span>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  <div className="bg-gray-50 rounded-xl p-1.5 sm:p-2 flex flex-col items-center">
                    <span className="text-sm sm:text-base font-black text-beauty-charcoal">
                      {toPersianDigits(pad(timeLeft.seconds))}
                    </span>
                    <b className="text-[10px] sm:text-[11px] font-normal text-gray-400">ثانیه</b>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-1.5 sm:p-2 flex flex-col items-center">
                    <span className="text-sm sm:text-base font-black text-beauty-charcoal">
                      {toPersianDigits(pad(timeLeft.minutes))}
                    </span>
                    <b className="text-[10px] sm:text-[11px] font-normal text-gray-400">دقیقه</b>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-1.5 sm:p-2 flex flex-col items-center">
                    <span className="text-sm sm:text-base font-black text-beauty-charcoal">
                      {toPersianDigits(pad(timeLeft.hours))}
                    </span>
                    <b className="text-[10px] sm:text-[11px] font-normal text-gray-400">ساعت</b>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-1.5 sm:p-2 flex flex-col items-center">
                    <span className="text-sm sm:text-base font-black text-beauty-charcoal">
                      {toPersianDigits(pad(timeLeft.days))}
                    </span>
                    <b className="text-[10px] sm:text-[11px] font-normal text-gray-400">روز</b>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Product Offer Card Box */}
          <div className="lg:col-span-8 bg-white rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col justify-center overflow-hidden">
            <Swiper
              dir="rtl"
              modules={[Autoplay]}
              autoplay={{ delay: 7000, disableOnInteraction: false }}
              slidesPerView={1}
              spaceBetween={24}
              className="w-full"
            >
              {displayProducts.slice(0, 6).map((prod) => {
                const isAdded = addedId === prod._id;
                const productUrl = `/product/${prod.slug || prod._id}`;
                const isOutOfStock =
                  prod.inStock === false ||
                  (prod.stock !== undefined && prod.stock !== null && Number(prod.stock) <= 0) ||
                  (prod.stockCount !== undefined && prod.stockCount !== null && Number(prod.stockCount) <= 0);

                return (
                  <SwiperSlide key={prod._id}>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 items-center">
                      
                      {/* Product Image */}
                      <div className="sm:col-span-5 flex justify-center order-1 sm:order-2">
                        <Link
                          to={productUrl}
                          className="relative w-48 h-48 sm:w-56 sm:h-56 bg-gray-50 rounded-2xl p-3 flex items-center justify-center overflow-hidden hover:scale-105 transition-transform duration-300"
                        >
                          <img
                            src={prod.images?.[0] || '/demo-assets/product-2.png'}
                            alt={prod.nameFa}
                            className={`max-w-full max-h-full object-contain ${isOutOfStock ? 'grayscale-[45%] opacity-70' : ''}`}
                            onError={(e) => {
                              e.target.src = '/demo-assets/product-2.png';
                            }}
                          />
                          {isOutOfStock && (
                            <div className="absolute inset-0 bg-white/45 backdrop-blur-[1.5px] flex items-center justify-center rounded-2xl z-10 pointer-events-none">
                              <span className="bg-rose-600 text-white text-xs sm:text-sm font-black px-3.5 py-1.5 rounded-full shadow-md tracking-wide border border-white/50">
                                ناموجود
                              </span>
                            </div>
                          )}
                        </Link>
                      </div>

                      {/* Product Information */}
                      <div className="sm:col-span-7 flex flex-col justify-between h-full order-2 sm:order-1 text-right">
                        <div>
                          {prod.categoryFa && (
                            <Link
                              to={`/shop?category=${prod.categorySlug || prod.categoryFa}`}
                              className="inline-block text-[11px] font-bold text-beauty-primary bg-beauty-primary-light px-3 py-1 rounded-full mb-2.5"
                            >
                              {prod.categoryFa}
                            </Link>
                          )}
                          
                          <Link to={productUrl} className="block group">
                            <h3 className="text-base sm:text-lg font-black text-beauty-charcoal group-hover:text-beauty-primary transition-colors leading-relaxed mb-2">
                              {prod.nameFa}
                            </h3>
                          </Link>

                          <p className="text-xs sm:text-sm text-beauty-gray leading-relaxed mb-4 line-clamp-2">
                            {prod.description || 'یک انتخاب بی‌نظیر برای زیبایی و سلامت شما با فرمولاسیون گیاهی و تضمین کیفیت اصلی بیوتی‌شاپ.'}
                          </p>
                        </div>

                        {/* Action Bar (Price & Button) */}
                        <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex flex-col">
                            {prod.salePrice && prod.price > prod.salePrice && (
                              <span className="text-xs text-gray-400 line-through">
                                {formatNumber(prod.price)} تومان
                              </span>
                            )}
                            <div className="flex items-baseline gap-1">
                              <span className="text-xl sm:text-2xl font-black text-beauty-charcoal">
                                {formatNumber(prod.salePrice || prod.price)}
                              </span>
                              <span className="text-xs font-medium text-gray-500">تومان</span>
                            </div>
                          </div>

                          {isOutOfStock ? (
                            <button
                              type="button"
                              disabled
                              className="w-full sm:w-auto px-6 py-3 font-bold text-xs sm:text-sm bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"
                              style={{ borderRadius: '0 20px 0 20px' }}
                            >
                              ناموجود
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => handleAddToCart(e, prod)}
                              className={`w-full sm:w-auto px-6 py-3 rounded-0-20 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
                                isAdded
                                  ? 'bg-[#EA3788] text-white shadow-glow-primary'
                                  : 'bg-[#FFF0F6] text-[#EA3788] hover:bg-[#EA3788] hover:text-white border border-[#FCE7F3] hover:border-transparent'
                              }`}
                              style={{ borderRadius: '0 20px 0 20px' }}
                            >
                              {isAdded ? (
                                <>
                                  <Check className="w-4 h-4" />
                                  <span>اضافه شد</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingBag className="w-4 h-4" />
                                  <span>افزودن به سبد خرید</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                      </div>

                    </div>
                  </SwiperSlide>
                );
              })}
            </Swiper>
          </div>

        </div>
      </section>
    </div>
  );
}
