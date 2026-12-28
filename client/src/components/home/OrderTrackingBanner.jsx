import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, ArrowLeft, Search, ShieldCheck } from 'lucide-react';

export default function OrderTrackingBanner() {
  const [code, setCode] = useState('');
  const navigate = useNavigate();

  const handleTrack = (e) => {
    e.preventDefault();
    if (code.trim()) {
      navigate(`/tracking?code=${encodeURIComponent(code.trim())}`);
    } else {
      navigate('/tracking');
    }
  };

  return (
    <section className="mb-12">
      <div className="relative overflow-hidden rounded-card bg-gradient-to-r from-beauty-primary via-[#e4428e] to-[#f08b60] p-6 sm:p-8 text-white shadow-card">
        {/* Background decorative elements */}
        <div className="absolute -left-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute right-1/3 -top-10 w-36 h-36 bg-beauty-secondary/20 rounded-full blur-xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* Title & Info */}
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-right">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 shadow-inner">
              <Truck className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 justify-center lg:justify-start">
                <h3 className="text-lg sm:text-xl font-black text-white">
                  سامانه رهگیری و پیگیری لحظه‌ای سفارشات
                </h3>
                <span className="hidden sm:inline-flex items-center gap-1 bg-white/20 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  <ShieldCheck className="w-3 h-3 text-emerald-300" />
                  آنلاین
                </span>
              </div>
              <p className="text-xs sm:text-sm text-pink-100 mt-1">
                کد رهگیری پیامک‌شده را وارد کنید تا از آخرین موقعیت مرسوله خود مطلع شوید.
              </p>
            </div>
          </div>

          {/* Input & Action */}
          <form onSubmit={handleTrack} className="w-full lg:w-auto flex-1 max-w-md">
            <div className="relative flex items-center bg-white rounded-full p-1.5 shadow-lg border border-white/40">
              <div className="pr-3.5 pl-2 text-gray-400 flex items-center justify-center shrink-0">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="کد پیگیری سفارش یا بارکد پستی (مثلاً: BTY-849102)"
                className="w-full py-2 px-2 bg-transparent text-xs sm:text-sm text-beauty-charcoal placeholder:text-gray-400 focus:outline-none text-right font-medium"
              />
              <button
                type="submit"
                className="h-10 px-5 rounded-full bg-gradient-to-r from-[#FF6B8B] to-[#EA3788] hover:opacity-95 text-white text-xs font-black flex items-center justify-center gap-1.5 shrink-0 shadow-md transition-all active:scale-95"
              >
                <span>رهگیری</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
