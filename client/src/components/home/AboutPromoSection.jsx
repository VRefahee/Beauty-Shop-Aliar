import React from 'react';
import { toPersianDigits } from '../../utils/formatters';

export default function AboutPromoSection() {
  const stats = [
    { value: '+9', label: 'میلیون کاربر' },
    { value: '+4', label: 'هزار تنوع محصولات' },
    { value: '+1.5', label: 'هزار فروشنده فعال' },
    { value: '+30', label: 'هزار سفارش انجام شده' },
  ];

  return (
    <section className="bg-white rounded-card p-6 sm:p-10 border border-beauty-border-dim/40 shadow-card mb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Lipstick Illustration on Right (in RTL) */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center relative">
          <div className="relative z-10 w-full max-w-[280px] sm:max-w-[320px] transition-transform duration-500 hover:scale-105">
            <img
              src="/demo-assets/about-img.png"
              alt="درباره بیوتی شاپ"
              className="w-full h-auto drop-shadow-xl"
              onError={(e) => {
                e.target.src = 'https://webintheme.ir/wp/beauty/wp-content/themes/beauty_shop/inc/elementor/img/about-img.png';
              }}
            />
          </div>

          {/* Decorative background glow */}
          <div className="absolute -bottom-4 w-48 h-48 bg-beauty-primary/10 rounded-full blur-2xl pointer-events-none -z-0"></div>
        </div>

        {/* Text & Stats on Left (in RTL) */}
        <div className="lg:col-span-8 flex flex-col justify-center">
          {/* Section Header */}
          <div className="flex items-center gap-4 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" width="31" height="47" viewBox="0 0 31 47" fill="none" className="shrink-0">
              <path d="M13.1301 30.55C16.1338 33.5784 16.1338 38.4883 13.1301 41.5167L7.69143 47L2.25277 41.5167C-0.750923 38.4883 -0.750923 33.5784 2.25277 30.55L7.69143 25.0667L13.1301 30.55Z" fill="#EA3788"/>
              <path d="M25.5613 28.9833C22.5576 32.0117 17.6877 32.0117 14.684 28.9833L9.24535 23.5L14.684 18.0167C17.6877 14.9883 22.5576 14.9883 25.5613 18.0167L31 23.5L25.5613 28.9833Z" fill="#EA3788"/>
              <path d="M13.1301 5.48333C16.1338 8.51169 16.1338 13.4216 13.1301 16.45L7.69143 21.9333L2.25277 16.45C-0.750923 13.4216 -0.750923 8.51169 2.25277 5.48333L7.69143 0L13.1301 5.48333Z" fill="#FF6B8B"/>
            </svg>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-beauty-charcoal">درباره بیوتی شاپ</h2>
              <span className="text-xs font-semibold text-gray-400 font-sans tracking-wide">About Beauty Shop</span>
            </div>
          </div>

          {/* Description Paragraph */}
          <p className="text-sm sm:text-[15px] text-gray-600 leading-8 mb-8 text-justify">
            هدف ما فراهم کردن تجربه‌ای بی‌نظیر برای مشتریان‌مان است. ما به شما این امکان را می‌دهیم تا با دسترسی به جدیدترین و محبوب‌ترین برندهای لوازم آرایشی و بهداشتی اصل، ظاهر و احساس فوق‌العاده‌ای داشته باشید. از آرایش صورت و چشم گرفته تا محصولات مراقبت تخصصی پوست و مو، در فروشگاه ما هر آنچه که برای زیبایی و سلامت شما لازم است، با ضمانت اصالت ۱۰۰٪ مهیا شده است.
          </p>

          {/* 4 Stat Boxes */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {stats.map((stat, idx) => (
              <div
                key={idx}
                className="bg-beauty-background rounded-2xl p-4 text-center border border-gray-100 hover:border-beauty-primary/30 transition-colors group"
              >
                <b className="block text-2xl sm:text-3xl font-black text-beauty-primary group-hover:scale-105 transition-transform">
                  {toPersianDigits(stat.value)}
                </b>
                <span className="text-xs text-gray-500 font-medium mt-1 block">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
