import React from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade, Pagination } from 'swiper/modules';
import { ArrowLeft, Flame, ShieldCheck } from 'lucide-react';

import 'swiper/css';
import 'swiper/css/effect-fade';
import 'swiper/css/pagination';

export default function HeroSlider() {
  const slides = [
    {
      id: 1,
      badge: '✨ اصالت ۱۰۰٪ تضمین‌شده کالاها',
      badgeIcon: ShieldCheck,
      title: 'در سلورا بیوتی، زیبایی محدودیت ندارد!',
      subtitle: 'تخفیف‌های ویژه تا ۵۰٪ روی برترین برندهای اصل آرایشی و مراقبت پوست',
      image: '/demo-assets/slider.png',
      link: '/shop',
      buttonText: 'مشاهده و خرید محصولات',
      gradient: 'from-[#EA3788] via-[#FF4D8D] to-[#FF85A2]',
      glowColor: 'bg-pink-300/30',
      isBannerPhoto: false,
    },
    {
      id: 2,
      badge: '🔥 پیشنهادهای شگفت‌انگیز روز',
      badgeIcon: Flame,
      title: 'مجموعه مراقبت و سلامت پوست',
      subtitle: 'ارسال سریع به سراسر کشور با ضمانت بازگشت وجه و مشاوره تخصصی',
      image: '/demo-assets/hero-banner-2.jpg',
      link: '/shop?offers=true',
      buttonText: 'مشاهده شگفت‌انگیزها',
      gradient: 'from-[#C20058] via-[#EA3788] to-[#FF6B8B]',
      glowColor: 'bg-rose-300/30',
      isBannerPhoto: true,
    },
  ];

  return (
    <section className="relative mb-6 sm:mb-10 w-full overflow-hidden">
      <div className="w-full rounded-[24px] sm:rounded-[32px] overflow-hidden shadow-lg shadow-pink-500/10 border border-pink-100/50">
        <Swiper
          modules={[Autoplay, EffectFade, Pagination]}
          effect="fade"
          fadeEffect={{ crossFade: true }}
          loop={true}
          autoplay={{
            delay: 5000,
            disableOnInteraction: false,
          }}
          pagination={{
            clickable: true,
            bulletClass: 'hero-swiper-bullet',
            bulletActiveClass: 'hero-swiper-bullet-active',
          }}
          className="w-full"
        >
          {slides.map((slide) => {
            const BadgeIcon = slide.badgeIcon;
            return (
              <SwiperSlide key={slide.id}>
                <div
                  className={`w-full min-h-[220px] sm:min-h-[280px] md:min-h-[340px] bg-gradient-to-l ${slide.gradient} relative overflow-hidden flex items-center px-4 sm:px-8 md:px-12 py-5 sm:py-7`}
                >
                  {/* Decorative Glow Circles */}
                  <div
                    className={`absolute -bottom-12 -left-12 w-48 sm:w-72 h-48 sm:h-72 rounded-full blur-3xl pointer-events-none ${slide.glowColor}`}
                  />
                  <div className="absolute top-0 right-1/4 w-36 sm:w-56 h-36 sm:h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />

                  {/* Two Column Grid */}
                  <div className="w-full grid grid-cols-12 items-center gap-3 sm:gap-6 relative z-10">
                    {/* Right Column: Text & CTA */}
                    <div className="col-span-7 sm:col-span-7 md:col-span-7 text-white flex flex-col justify-center">
                      {/* Badge */}
                      <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-[10px] sm:text-xs font-bold w-fit mb-1.5 sm:mb-3 shadow-xs">
                        <BadgeIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 fill-amber-300 shrink-0" />
                        <span>{slide.badge}</span>
                      </div>

                      {/* Main Title */}
                      <h2 className="text-sm sm:text-2xl md:text-3xl lg:text-4xl font-black leading-snug sm:leading-tight mb-1 sm:mb-2 drop-shadow-xs">
                        {slide.title}
                      </h2>

                      {/* Subtitle */}
                      {slide.subtitle && (
                        <p className="text-[11px] sm:text-sm md:text-base text-white/90 font-medium leading-relaxed max-w-md mb-3 sm:mb-5 line-clamp-2 sm:line-clamp-none">
                          {slide.subtitle}
                        </p>
                      )}

                      {/* Action Button */}
                      <div>
                        <Link
                          to={slide.link}
                          className="inline-flex items-center gap-1 sm:gap-2 px-3.5 sm:px-5 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white text-[#EA3788] hover:text-[#C20058] font-black text-xs sm:text-sm shadow-md shadow-black/10 hover:bg-pink-50 hover:scale-105 active:scale-95 transition-all w-fit"
                        >
                          <span>{slide.buttonText}</span>
                          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </Link>
                      </div>
                    </div>

                    {/* Left Column: Product Photo */}
                    <div className="col-span-5 sm:col-span-5 md:col-span-5 flex items-center justify-center relative">
                      <div className="relative w-full flex items-center justify-center">
                        {slide.isBannerPhoto ? (
                          <div className="w-full max-h-[160px] sm:max-h-[240px] md:max-h-[290px] rounded-2xl overflow-hidden shadow-2xl ring-2 sm:ring-4 ring-white/30 transform sm:rotate-1 hover:rotate-0 transition-transform duration-300">
                            <img
                              src={slide.image}
                              alt={slide.title}
                              className="w-full h-full object-cover object-center select-none"
                            />
                          </div>
                        ) : (
                          <img
                            src={slide.image}
                            alt={slide.title}
                            className="max-h-[160px] sm:max-h-[230px] md:max-h-[300px] w-auto max-w-full object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.25)] select-none hover:scale-105 transition-transform duration-300"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </SwiperSlide>
            );
          })}
        </Swiper>
      </div>
    </section>
  );
}
