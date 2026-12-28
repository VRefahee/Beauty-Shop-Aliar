import React, { useState } from 'react';
import { Heart, Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react';

export default function CustomerReviews() {
  const [likes, setLikes] = useState({});

  const reviews = [
    {
      id: 1,
      name: 'فاطمه مهربان',
      role: 'مشتری دائمی',
      avatar: '/demo-assets/customer-1.png',
      rating: 5,
      comment: 'من از خرید از بیوتی شاپ کاملاً راضی‌ام! محصولات کاملاً اصل و باکیفیت هستن و همیشه جدیدترین برندهای آرایشی رو می‌تونم با ضمانت معتبر اینجا پیدا کنم. بسته‌بندی عالی بود.',
      likeCount: 42,
    },
    {
      id: 2,
      name: 'سحر محمودی',
      role: 'مشتری',
      avatar: '/demo-assets/customer-2.png',
      rating: 5,
      comment: 'تنوع محصولات مراقبت از پوست فوق‌العاده‌ست. ارسال سفارش‌ها هم بسیار سریع انجام میشه. پشتیبانی بسیار باحوصله راهنماییم کردن تا محصول متناسب پوستم رو انتخاب کنم.',
      likeCount: 38,
    },
    {
      id: 3,
      name: 'نیلوفر رضوانی',
      role: 'میکاپ آرتیست',
      avatar: '/demo-assets/customer-1.png',
      rating: 5,
      comment: 'به عنوان میکاپ آرتیست، اصالت محصولات برام اولویت اوله. بیوتی شاپ خیالم رو از بابت اصل بودن لوازم آرایش کاملاً راحت کرده. تخفیف‌های شگفت‌انگیزشون هم کم‌نظیره.',
      likeCount: 56,
    },
  ];

  const toggleLike = (id) => {
    setLikes((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <section className="mb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Right Header Box (Head Customer Reviews) */}
        <div className="lg:col-span-4">
          <div className="h-full bg-white rounded-card p-6 sm:p-8 border border-beauty-border-dim/40 shadow-card flex flex-col justify-between relative overflow-hidden">
            <div>
              <div className="w-24 h-24 mb-4 flex items-center justify-center">
                <img
                  src="/demo-assets/review.png"
                  alt="نظرات مشتریان"
                  className="max-w-full max-h-full object-contain drop-shadow-md"
                  onError={(e) => {
                    e.target.src = 'https://webintheme.ir/wp/beauty/wp-content/themes/beauty_shop/inc/elementor/img/review.png';
                  }}
                />
              </div>
              <h3 className="text-xl font-black text-beauty-charcoal mb-1">
                نظرات مشتریان
              </h3>
              <span className="text-xs font-semibold text-gray-400 font-sans tracking-wide block mb-4">
                Customer’s Review
              </span>
              <p className="text-xs text-gray-500 leading-relaxed text-justify">
                فروشگاه لوازم آرایشی ما با هدف ارائه محصولات باکیفیت و اورجینال در حوزه زیبایی و سلامت تأسیس شده است. ما به دنبال ایجاد تجربه‌ای دلپذیر و ماندگار برای شما هستیم.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs font-bold text-beauty-primary">
                +۱۰,۰۰۰ رضایت ثبت شده
              </span>
              <div className="flex items-center gap-1 text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-current" />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Left Reviews Carousel/Cards */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-full">
            {reviews.slice(0, 2).map((rev) => {
              const isLiked = likes[rev.id];
              return (
                <div
                  key={rev.id}
                  className="bg-white rounded-card p-6 border border-beauty-border-dim/40 shadow-card flex flex-col justify-between relative group hover:border-beauty-primary/30 transition-all"
                >
                  <div>
                    {/* Customer Info */}
                    <div className="flex items-center gap-3.5 mb-4">
                      <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-pink-100 shrink-0 bg-pink-50">
                        <img
                          src={rev.avatar}
                          alt={rev.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          onError={(e) => {
                            e.target.src = 'https://webintheme.ir/wp/beauty/wp-content/themes/beauty_shop/inc/elementor/img/customer-1.png';
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-black text-beauty-charcoal">
                          {rev.name}
                        </h4>
                        <span className="text-[11px] text-gray-400 block mt-0.5">
                          {rev.role}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-current" />
                        ))}
                      </div>
                    </div>

                    {/* Review Text */}
                    <p className="text-xs text-gray-600 leading-relaxed text-justify">
                      {rev.comment}
                    </p>
                  </div>

                  {/* Bottom Like Bar */}
                  <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[11px] text-gray-400">
                      خریدار تأیید شده بیوتی‌شاپ
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleLike(rev.id)}
                      className={`flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-bold transition-colors ${
                        isLiked
                          ? 'bg-pink-50 text-beauty-primary'
                          : 'bg-gray-50 text-gray-400 hover:text-beauty-primary'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                      <span>{rev.likeCount + (isLiked ? 1 : 0)}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
