import React from 'react';
import { Sparkles, Truck, ShieldCheck } from 'lucide-react';

export default function TopNotificationBar() {
  return (
    <div className="bg-beauty-primary text-white py-2 px-4 text-xs sm:text-sm font-medium transition-all shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 animate-pulse text-pink-200" />
          <span>جشنواره زیبایی بهار: تا ۵۰٪ تخفیف روی محصولات منتخب پوست و مو!</span>
        </div>
        <div className="hidden md:flex items-center gap-6 text-xs opacity-95">
          <div className="flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-pink-200" />
            <span>ارسال رایگان برای خریدهای بالای ۱,۵۰۰,۰۰۰ تومان</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-pink-200" />
            <span>ضمانت اصالت ۱۰۰٪ تمامی برندها</span>
          </div>
        </div>
      </div>
    </div>
  );
}
