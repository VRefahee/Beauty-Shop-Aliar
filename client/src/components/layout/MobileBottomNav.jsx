import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import { useAuthStore } from '../../store/useAuthStore';
import { getSettings } from '../../services/api';
import { toPersianDigits } from '../../utils/formatters';
import {
  Home,
  Headphones,
  LayoutGrid,
  User,
  X,
  Phone,
  Package,
  MessageSquare,
  Clock,
  ChevronLeft,
} from 'lucide-react';

export default function MobileBottomNav() {
  const location = useLocation();
  const pathname = location.pathname;

  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportPhone, setSupportPhone] = useState('09914226416');
  const cartItemCount = useCartStore((state) => state.getTotalItems());
  const { isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    getSettings()
      .then((res) => {
        if (res?.settings?.phone) {
          setSupportPhone(res.settings.phone);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const isHome = pathname === '/';
  const isShop = pathname.startsWith('/shop') || pathname.startsWith('/product');
  const isCart = pathname === '/cart';
  const isProfile = pathname === '/profile' || pathname === '/login';

  return (
    <>
      {/* Floating Light Pink-Tinted Bottom Navigation Bar (مطابق تصویر دقیق ارسالی) */}
      <nav
        aria-label="ناوبری موبایل"
        className="fixed bottom-3 inset-x-3 sm:inset-x-6 max-w-md mx-auto z-40 lg:hidden pointer-events-auto"
      >
        <div className="bg-white/95 backdrop-blur-xl border border-gray-100 rounded-[32px] px-2 py-2 shadow-[0_10px_35px_rgba(0,0,0,0.14)]">
          <div className="flex items-center justify-between">
            
            {/* ۱. خانه (Home) */}
            <Link
              to="/"
              className="flex flex-col items-center justify-center flex-1 py-0.5 group"
            >
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center transition-all ${
                  isHome
                    ? 'bg-[#FCE7F3] ring-2 ring-[#EA3788]/25 scale-105 shadow-sm'
                    : 'bg-[#FFF0F6] hover:bg-[#FCE7F3]'
                }`}
              >
                <Home className="w-5 h-5 fill-[#EA3788] text-[#EA3788]" />
              </div>
              <span className={`text-[11px] font-bold mt-1 tracking-tight ${isHome ? 'text-[#EA3788]' : 'text-gray-800'}`}>
                خانه
              </span>
            </Link>

            {/* ۲. پشتیبانی (Support) */}
            <button
              type="button"
              onClick={() => setSupportModalOpen(true)}
              className="flex flex-col items-center justify-center flex-1 py-0.5 group"
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#FFF0F6] border-2 border-white shadow-[0_0_0_1.5px_#FCE7F3] flex items-center justify-center hover:bg-[#FCE7F3] transition-all">
                <Headphones className="w-5 h-5 fill-[#EA3788] text-[#EA3788]" />
              </div>
              <span className="text-[11px] font-bold text-gray-800 mt-1 tracking-tight">
                پشتیبانی
              </span>
            </button>

            {/* ۳. فروشگاه (Shop) */}
            <Link
              to="/shop"
              className="flex flex-col items-center justify-center flex-1 py-0.5 group"
            >
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center transition-all ${
                  isShop
                    ? 'bg-[#FCE7F3] ring-2 ring-[#EA3788]/25 scale-105 shadow-sm'
                    : 'bg-[#FFF0F6] hover:bg-[#FCE7F3]'
                }`}
              >
                <LayoutGrid className="w-5 h-5 fill-[#EA3788] text-[#EA3788]" />
              </div>
              <span className={`text-[11px] font-bold mt-1 tracking-tight ${isShop ? 'text-[#EA3788]' : 'text-gray-800'}`}>
                فروشگاه
              </span>
            </Link>

            {/* ۴. سبد خرید (Cart with Counter) */}
            <Link
              to="/cart"
              className="flex flex-col items-center justify-center flex-1 py-0.5 group"
            >
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#FFF0F6] border-2 border-white shadow-[0_0_0_1.5px_#FCE7F3] flex items-center justify-center transition-all relative ${
                  isCart ? 'scale-105 ring-2 ring-[#EA3788]/25' : 'hover:bg-[#FCE7F3]'
                }`}
              >
                <div className="relative flex items-center justify-center text-[#EA3788]">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="21" viewBox="0 0 15 16" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M10.5093 2.58333C10.6086 3.0416 10.6246 3.51036 10.5593 3.96905C12.1861 4.35736 13.4687 5.5792 13.8922 7.15803L13.9541 7.38875C14.396 9.03652 14.2896 10.7774 13.6501 12.3632L13.5749 12.5494C12.8889 14.2504 11.3268 15.4739 9.46648 15.7674L8.86103 15.8629C7.70204 16.0457 6.52016 16.0457 5.36117 15.8629L4.75573 15.7674C2.89541 15.4739 1.33332 14.2504 0.647269 12.5494L0.572158 12.3632C-0.0674077 10.7774 -0.1738 9.03652 0.268158 7.38876L0.330043 7.15803C0.75351 5.5792 2.03609 4.35736 3.66297 3.96905C3.59761 3.51036 3.61357 3.0416 3.7129 2.58333C3.9919 1.29602 5.04961 0.30175 6.38605 0.0705154L6.48103 0.0540814C6.89779 -0.0180271 7.32443 -0.0180271 7.74119 0.0540813L7.83617 0.0705146C9.17261 0.301749 10.2303 1.29602 10.5093 2.58333ZM6.70678 1.279C6.97422 1.23273 7.248 1.23273 7.51544 1.279L7.61042 1.29543C8.4314 1.43748 9.08115 2.04826 9.25254 2.83906C9.3176 3.13923 9.33102 3.44592 9.294 3.74706C7.84565 3.55301 6.37657 3.553 4.92823 3.74706C4.8912 3.44592 4.90462 3.13923 4.96968 2.83906C5.14108 2.04826 5.79083 1.43748 6.6118 1.29543L6.70678 1.279Z"
                    />
                  </svg>
                  {cartItemCount > 0 && (
                    <span className="absolute -top-2 -left-2.5 min-w-[17px] h-[17px] px-1 bg-[#EA3788] text-white text-[10px] font-black rounded-full flex items-center justify-center ring-2 ring-white shadow-sm">
                      {toPersianDigits(cartItemCount)}
                    </span>
                  )}
                </div>
              </div>
              <span className={`text-[11px] font-bold mt-1 tracking-tight ${isCart ? 'text-[#EA3788]' : 'text-gray-800'}`}>
                سبد خرید
              </span>
            </Link>

            {/* ۵. ورود / حساب (Account) */}
            <Link
              to={isAuthenticated ? '/profile' : '/login'}
              className="flex flex-col items-center justify-center flex-1 py-0.5 group"
            >
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center transition-all ${
                  isProfile
                    ? 'bg-[#FCE7F3] ring-2 ring-[#EA3788]/25 scale-105 shadow-sm'
                    : 'bg-[#FFF0F6] hover:bg-[#FCE7F3]'
                }`}
              >
                <User className="w-5 h-5 fill-[#EA3788] text-[#EA3788]" />
              </div>
              <span className={`text-[11px] font-bold mt-1 tracking-tight truncate max-w-[50px] ${isProfile ? 'text-[#EA3788]' : 'text-gray-800'}`}>
                {isAuthenticated ? (user?.name?.split(' ')?.[0] || 'حساب') : 'ورود'}
              </span>
            </Link>

          </div>
        </div>
      </nav>

      {/* Support Modal / Drawer */}
      {supportModalOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => setSupportModalOpen(false)}
          />
          <div className="fixed inset-x-0 bottom-0 bg-white rounded-t-[32px] shadow-2xl z-50 p-5 max-h-[80vh] overflow-y-auto animate-in slide-in-from-bottom duration-300">
            {/* Top Pull Bar */}
            <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-4" />

            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#FFF0F6] flex items-center justify-center">
                  <Headphones className="w-5 h-5 text-[#EA3788]" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-800">پشتیبانی مشتریان بیوتی‌شاپ</h3>
                  <span className="text-[11px] text-gray-400">پاسخگویی سریع و راهنمایی خرید</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSupportModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Direct Call Button */}
              <a
                href={`tel:${supportPhone.replace(/\s+/g, '')}`}
                className="flex items-center justify-between p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/70 rounded-2xl text-emerald-800 hover:shadow-sm transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold">تماس تلفنی با کارشناس پشتیبانی</div>
                    <div className="text-[10px] text-emerald-600 mt-0.5">پاسخگویی مستقیم در ساعات اداری</div>
                  </div>
                </div>
                <b className="text-sm text-emerald-900 font-bold">{toPersianDigits(supportPhone)}</b>
              </a>

              {/* Order Tracking Link */}
              <Link
                to="/order-tracking"
                onClick={() => setSupportModalOpen(false)}
                className="flex items-center justify-between p-3.5 bg-gray-50 hover:bg-pink-50/60 border border-gray-100 rounded-2xl text-gray-700 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF0F6] text-[#EA3788] flex items-center justify-center">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-800">پیگیری وضعیت سفارش</div>
                    <div className="text-[10px] text-gray-400 mt-0.5">رهگیری لحظه‌ای مرسوله با کد پیگیری</div>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 text-gray-400" />
              </Link>

              {/* Contact Page Message Link */}
              <Link
                to="/contact"
                onClick={() => setSupportModalOpen(false)}
                className="flex items-center justify-between p-3.5 bg-gray-50 hover:bg-pink-50/60 border border-gray-100 rounded-2xl text-gray-700 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-800">ارسال پیام و فرم مشاوره</div>
                    <div className="text-[10px] text-gray-400 mt-0.5">ثبت تیکت و پیام برای مدیریت و پشتیبانی</div>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 text-gray-400" />
              </Link>

              {/* Working Hours Info */}
              <div className="p-3 bg-gray-50/80 rounded-2xl flex items-center gap-2.5 text-[11px] text-gray-500 border border-gray-100/80">
                <Clock className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <span>ساعات کاری پشتیبانی: شنبه تا چهارشنبه ۹ الی ۱۸ | پنج‌شنبه ۹ الی ۱۴</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
