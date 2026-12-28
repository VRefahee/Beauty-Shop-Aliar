import React from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, ShieldCheck, CalendarClock, AlertCircle, PhoneCall, CheckCircle2 } from 'lucide-react';
import SEO from '../components/common/SEO';

export default function PaymentTermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <SEO
        title="شرایط و روش‌های پرداخت در فروشگاه سلورا بیوتی"
        description="شرایط و روش‌های پرداخت آنلاین از طریق درگاه بیت‌پی (BitPay) و خرید اقساطی در فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی."
        canonical="https://selurabeauty.ir/payment-terms"
        keywords="شرایط پرداخت سلورا بیوتی, روش های پرداخت سلورا بیوتی, پرداخت آنلاین بیت پی, خرید اقساطی لوازم آرایشی"
      />

      {/* Breadcrumb / Quick Nav */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs text-gray-500">
        <div className="flex items-center gap-2">
          <Link to="/" className="hover:text-[#EA3788] transition-colors">صفحه اصلی</Link>
          <span>/</span>
          <span className="text-gray-800 font-bold">شرایط و روش‌های پرداخت</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/shipping-terms" className="px-3 py-1.5 rounded-xl bg-white border border-gray-200 hover:border-[#EA3788] hover:text-[#EA3788] transition-colors">
            شرایط ارسال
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
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 text-amber-700 text-xs font-bold mb-4">
            <CreditCard className="w-4 h-4 text-[#EA3788]" />
            <span>راهنمای پرداخت و تسویه حساب</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900 leading-relaxed mb-4">
            شرایط و روش‌های پرداخت در فروشگاه سلورا بیوتی 💛
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-8 text-justify">
            فروشگاه اینترنتی سلورا بیوتی با هدف فراهم کردن تجربه‌ای آسان، مطمئن و لذت‌بخش از خرید محصولات آرایشی و بهداشتی، امکان پرداخت هزینه سفارش‌ها را از طریق روش‌های پرداخت آنلاین و خرید اقساطی برای مشتریان عزیز فراهم کرده است.
          </p>
        </div>

        {/* Section 1 */}
        <div className="bg-pink-50/40 rounded-2xl p-5 sm:p-6 border border-pink-100/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EA3788] text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              ۱. پرداخت آنلاین از طریق درگاه بیت‌پی
            </h2>
          </div>
          <p className="text-sm text-gray-700 leading-8 text-justify">
            مشتریان عزیز می‌توانند پس از انتخاب محصولات موردنظر و افزودن آن‌ها به سبد خرید، سفارش خود را ثبت کرده و هزینه آن را از طریق درگاه پرداخت بیت‌پی (BitPay) پرداخت کنند. پرداخت آنلاین به شما این امکان را می‌دهد که بدون نیاز به مراجعه حضوری، خرید خود را به‌راحتی تکمیل کنید. لطفاً هنگام پرداخت، مبلغ نهایی سفارش و اطلاعات مربوط به خرید را بررسی کنید و پس از تکمیل موفقیت‌آمیز پرداخت، رسید یا اطلاعات تراکنش خود را نگه دارید.
          </p>
        </div>

        {/* Section 2 */}
        <div className="bg-emerald-50/50 rounded-2xl p-5 sm:p-6 border border-emerald-200/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <CalendarClock className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              ۲. خرید اعتباری و اقساطی در ۴ قسط با ترب‌پی (TorobPay)
            </h2>
          </div>
          <p className="text-sm text-gray-700 leading-8 text-justify">
            برای راحتی بیشتر مشتریان، امکان خرید اعتباری و اقساطی در ۴ قسط بدون سود و کارمزد از طریق درگاه رسمی <strong>ترب‌پی (TorobPay CPG)</strong> در صفحه تسویه‌حساب سبد خرید فراهم شده است. در این روش، تنها با پرداخت یک‌چهارم (۱/۴) مبلغ سفارش به عنوان پیش‌پرداخت در لحظه خرید، سفارش شما بلافاصله پردازش و ارسال می‌گردد و ۳ قسط باقی‌مانده را در ماه‌های آتی بدون کارمزد در سامانه ترب‌پی پرداخت خواهید کرد.
          </p>
        </div>

        {/* Important Notes */}
        <div className="bg-gray-50 rounded-2xl p-5 sm:p-6 border border-gray-200/70">
          <div className="flex items-center gap-2.5 mb-4">
            <AlertCircle className="w-5 h-5 text-[#EA3788] shrink-0" />
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              نکات مهم درباره پرداخت
            </h2>
          </div>
          <ul className="space-y-3.5 text-sm text-gray-700 leading-7">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#EA3788] shrink-0 mt-1.5" />
              <span>لطفاً پیش از پرداخت، مبلغ نهایی سفارش و هزینه‌های احتمالی ارسال را بررسی کنید.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#EA3788] shrink-0 mt-1.5" />
              <span>ثبت نهایی سفارش به تکمیل موفقیت‌آمیز مراحل پرداخت یا تأیید خرید اقساطی، مطابق با روش انتخاب‌شده، بستگی دارد.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#EA3788] shrink-0 mt-1.5" />
              <span>در صورت کسر وجه از حساب و ثبت نشدن سفارش، یا بروز مشکل در فرایند پرداخت، موضوع را از طریق پشتیبانی سلورا بیوتی پیگیری کنید.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#EA3788] shrink-0 mt-1.5" />
              <span>در صورت داشتن هرگونه سؤال درباره روش‌های پرداخت، می‌توانید از طریق راه‌های ارتباطی فروشگاه با پشتیبانی در تماس باشید.</span>
            </li>
          </ul>
        </div>

        {/* Footer Banner */}
        <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm sm:text-base font-extrabold text-gray-800 text-center sm:text-right">
            سلورا بیوتی؛ زیبایی در دسترس شما، با خریدی آسان و مطمئن. 💛
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA3788] hover:bg-[#d42b77] text-white text-xs font-bold transition-colors shrink-0"
          >
            <PhoneCall className="w-4 h-4" />
            <span>تماس با پشتیبانی</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
