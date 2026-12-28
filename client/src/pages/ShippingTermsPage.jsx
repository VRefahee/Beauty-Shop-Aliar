import React from 'react';
import { Link } from 'react-router-dom';
import { Truck, PackageCheck, Bike, AlertCircle, PhoneCall, CheckCircle2, Search } from 'lucide-react';
import SEO from '../components/common/SEO';

export default function ShippingTermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <SEO
        title="شرایط و روش‌های ارسال سفارش در سلورا بیوتی"
        description="شرایط و روش‌های ارسال سفارش از طریق پست پیشتاز و پیک در فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی."
        canonical="https://selurabeauty.ir/shipping-terms"
        keywords="شرایط ارسال سلورا بیوتی, روش های ارسال سلورا بیوتی, ارسال با پست پیشتاز, ارسال با پیک, پیگیری مرسوله سلورا بیوتی"
      />

      {/* Breadcrumb / Quick Nav */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs text-gray-500">
        <div className="flex items-center gap-2">
          <Link to="/" className="hover:text-[#EA3788] transition-colors">صفحه اصلی</Link>
          <span>/</span>
          <span className="text-gray-800 font-bold">شرایط و روش‌های ارسال</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/payment-terms" className="px-3 py-1.5 rounded-xl bg-white border border-gray-200 hover:border-[#EA3788] hover:text-[#EA3788] transition-colors">
            شرایط پرداخت
          </Link>
          <Link to="/return-policy" className="px-3 py-1.5 rounded-xl bg-white border border-gray-200 hover:border-[#EA3788] hover:text-[#EA3788] transition-colors">
            شرایط تست و مرجوعی
          </Link>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm space-y-8">
        {/* Header */}
        <div className="border-b border-gray-100 pb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pink-50 text-[#EA3788] text-xs font-bold mb-4">
            <Truck className="w-4 h-4" />
            <span>راهنمای ارسال و تحویل مرسولات</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900 leading-relaxed mb-4">
            📦 شرایط و روش‌های ارسال سفارش در سلورا بیوتی
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-8 text-justify">
            فروشگاه اینترنتی سلورا بیوتی با هدف ارائه تجربه‌ای آسان و رضایت‌بخش از خرید محصولات آرایشی و بهداشتی، سفارش‌های مشتریان عزیز را با دقت آماده‌سازی و ارسال می‌کند. ما تلاش می‌کنیم محصولات موردنظر شما در شرایط مناسب بسته‌بندی شده و در سریع‌ترین زمان ممکن به دستتان برسند.
          </p>
        </div>

        {/* Section 1 */}
        <div className="bg-pink-50/40 rounded-2xl p-5 sm:p-6 border border-pink-100/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EA3788] text-white flex items-center justify-center shrink-0 shadow-sm">
              <PackageCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              ۱. ارسال با پست پیشتاز 📮
            </h2>
          </div>
          <p className="text-sm text-gray-700 leading-8 text-justify">
            یکی از روش‌های ارسال سفارش‌ها در سلورا بیوتی، استفاده از خدمات پست پیشتاز است. مشتریان عزیز می‌توانند محصولات موردنظر خود را از طریق سایت سفارش دهند و سفارششان را در نشانی ثبت‌شده هنگام خرید دریافت کنند. پس از آماده‌سازی و تحویل مرسوله به پست، فرایند ارسال آغاز می‌شود. مدت زمان تحویل سفارش به مقصد، شرایط شرکت پست و عوامل مربوط به حمل‌ونقل بستگی دارد. در صورت ارائه کد رهگیری، می‌توانید وضعیت مرسوله خود را پیگیری کنید.
          </p>
        </div>

        {/* Section 2 */}
        <div className="bg-amber-50/40 rounded-2xl p-5 sm:p-6 border border-amber-100/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Bike className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              ۲. ارسال با پیک 🛵
            </h2>
          </div>
          <p className="text-sm text-gray-700 leading-8 text-justify">
            برای مشتریانی که امکان دریافت سفارش با پیک را دارند، این روش نیز در نظر گرفته شده است. ارسال با پیک با توجه به محدوده جغرافیایی، آدرس مشتری و امکان ارائه خدمات در مقصد انجام می‌شود. هزینه ارسال و زمان تقریبی تحویل، بر اساس شرایط سفارش و محدوده ارسال مشخص خواهد شد. برای اطلاع از امکان ارسال با پیک به شهر یا منطقه خود، می‌توانید پیش از ثبت سفارش با پشتیبانی سلورا بیوتی هماهنگ کنید.
          </p>
        </div>

        {/* Important Notes */}
        <div className="bg-gray-50 rounded-2xl p-5 sm:p-6 border border-gray-200/70">
          <div className="flex items-center gap-2.5 mb-4">
            <AlertCircle className="w-5 h-5 text-[#EA3788] shrink-0" />
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              نکات مهم درباره ارسال سفارش‌ها
            </h2>
          </div>
          <ul className="space-y-3.5 text-sm text-gray-700 leading-7">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#EA3788] shrink-0 mt-1.5" />
              <span>لطفاً هنگام ثبت سفارش، نام گیرنده، شماره تماس و آدرس دقیق خود را وارد کنید تا از بروز مشکلات احتمالی جلوگیری شود. هزینه ارسال و شرایط تحویل، مطابق با اطلاعات اعلام‌شده هنگام خرید محاسبه خواهد شد.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#EA3788] shrink-0 mt-1.5" />
              <span>در صورت نیاز به پیگیری سفارش یا دریافت اطلاعات بیشتر، می‌توانید از طریق راه‌های ارتباطی فروشگاه با پشتیبانی سلورا بیوتی در تماس باشید.</span>
            </li>
          </ul>
        </div>

        {/* Footer Banner */}
        <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm sm:text-base font-extrabold text-gray-800 text-center sm:text-right">
            💛 سلورا بیوتی؛ زیبایی را سفارش دهید و درب منزل تحویل بگیرید!
          </p>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/order-tracking"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>پیگیری سفارش</span>
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EA3788] hover:bg-[#d42b77] text-white text-xs font-bold transition-colors"
            >
              <PhoneCall className="w-4 h-4" />
              <span>تماس با پشتیبانی</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
