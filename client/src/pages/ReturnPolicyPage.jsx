import React from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Clock, ShieldCheck, Truck, MessageSquare, AlertCircle, PhoneCall } from 'lucide-react';
import SEO from '../components/common/SEO';

export default function ReturnPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <SEO
        title="شرایط تست، تعویض و مرجوعی محصولات سلورا بیوتی"
        description="شرایط تست، تعویض و مرجوعی محصولات آرایشی و بهداشتی در فروشگاه اینترنتی سلورا بیوتی، مهلت ۴۸ ساعته، شرایط پلمپ و نحوه ثبت درخواست."
        canonical="https://selurabeauty.ir/return-policy"
        keywords="شرایط مرجوعی سلورا بیوتی, تعویض کالا سلورا بیوتی, شرایط تست و مرجوعی محصولات آرایشی, قوانین بازگشت کالا سلورا بیوتی"
      />

      {/* Breadcrumb / Quick Nav */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs text-gray-500">
        <div className="flex items-center gap-2">
          <Link to="/" className="hover:text-[#EA3788] transition-colors">صفحه اصلی</Link>
          <span>/</span>
          <span className="text-gray-800 font-bold">شرایط تست، تعویض و مرجوعی</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/payment-terms" className="px-3 py-1.5 rounded-xl bg-white border border-gray-200 hover:border-[#EA3788] hover:text-[#EA3788] transition-colors">
            شرایط پرداخت
          </Link>
          <Link to="/shipping-terms" className="px-3 py-1.5 rounded-xl bg-white border border-gray-200 hover:border-[#EA3788] hover:text-[#EA3788] transition-colors">
            شرایط ارسال
          </Link>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm space-y-8">
        {/* Header */}
        <div className="border-b border-gray-100 pb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pink-50 text-[#EA3788] text-xs font-bold mb-4">
            <RotateCcw className="w-4 h-4" />
            <span>قوانین بازگشت و ضمانت کالا</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900 leading-relaxed mb-4">
            شرایط تست، تعویض و مرجوعی محصولات سلورا بیوتی
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-8 text-justify">
            فروشگاه اینترنتی سلورا بیوتی همواره تلاش می‌کند محصولات آرایشی و بهداشتی را با دقت و کیفیت مناسب به مشتریان عزیز ارائه دهد. برای ایجاد تجربه‌ای مطمئن از خرید، لطفاً پیش از ثبت سفارش، شرایط مربوط به تست و مرجوعی محصولات را مطالعه کنید.
          </p>
        </div>

        {/* Section 1 */}
        <div className="bg-pink-50/40 rounded-2xl p-5 sm:p-6 border border-pink-100/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EA3788] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Clock className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              ۱. شرایط مرجوعی محصولات
            </h2>
          </div>
          <p className="text-sm text-gray-700 leading-8 text-justify">
            امکان مرجوعی شامل تمام محصولات فروشگاه نمی‌شود و فقط محصولاتی که امکان مرجوعی آن‌ها در توضیحات محصول یا هنگام خرید اعلام شده باشد، مشمول این شرایط هستند. برای محصولات مشمول مرجوعی، مشتریان حداکثر ۴۸ ساعت پس از دریافت سفارش فرصت دارند درخواست خود را به پشتیبانی سلورا بیوتی اطلاع دهند.
          </p>
        </div>

        {/* Section 2 */}
        <div className="bg-amber-50/40 rounded-2xl p-5 sm:p-6 border border-amber-100/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              ۲. شرایط پذیرش مرجوعی
            </h2>
          </div>
          <p className="text-sm text-gray-700 leading-8 text-justify">
            برای پذیرفته شدن درخواست مرجوعی، محصول باید کاملاً سالم، استفاده‌نشده و دارای پلمپ اولیه باشد. محصولاتی که پلمپ آن‌ها باز شده یا مورد استفاده قرار گرفته‌اند، مشمول مرجوعی عادی نخواهند بود؛ مگر در مواردی که قوانین مربوطه یا شرایط اعلام‌شده فروشگاه ترتیب دیگری مقرر کرده باشد.
          </p>
        </div>

        {/* Section 3 */}
        <div className="bg-emerald-50/40 rounded-2xl p-5 sm:p-6 border border-emerald-100/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Truck className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              ۳. هزینه ارسال مرجوعی
            </h2>
          </div>
          <div className="space-y-3 text-sm text-gray-700 leading-8 text-justify">
            <p>
              اگر درخواست مرجوعی مربوط به تصمیم مشتری برای بازگرداندن محصول باشد، هزینه ارسال کالا به فروشگاه بر عهده مشتری خواهد بود.
            </p>
            <p>
              اما اگر اشتباه از طرف سلورا بیوتی باشد، برای مثال محصول اشتباهی ارسال شده باشد یا مغایرت سفارش ناشی از خطای فروشگاه باشد، هزینه ارسال و بازگشت کالا بر عهده سلورا بیوتی خواهد بود.
            </p>
          </div>
        </div>

        {/* Section 4 */}
        <div className="bg-purple-50/40 rounded-2xl p-5 sm:p-6 border border-purple-100/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              ۴. نحوه ثبت درخواست مرجوعی
            </h2>
          </div>
          <p className="text-sm text-gray-700 leading-8 text-justify mb-4">
            برای ثبت درخواست، لطفاً در مهلت تعیین‌شده از طریق راه‌های ارتباطی فروشگاه با پشتیبانی تماس بگیرید و شماره سفارش و دلیل درخواست خود را اعلام کنید. درخواست شما بررسی شده و مراحل بعدی به اطلاعتان خواهد رسید.
          </p>
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white/80 border border-purple-200/60 text-xs sm:text-sm text-gray-800 font-bold">
            <AlertCircle className="w-5 h-5 text-[#EA3788] shrink-0 mt-0.5" />
            <span>توجه: حقوق قانونی مشتریان در مواردی مانند کالای معیوب یا مغایر با سفارش، مطابق قوانین مربوطه محفوظ است.</span>
          </div>
        </div>

        {/* Footer Banner */}
        <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm sm:text-base font-extrabold text-gray-800 text-center sm:text-right">
            💛 سلورا بیوتی؛ اعتماد شما، ارزشمندترین سرمایه ماست.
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
