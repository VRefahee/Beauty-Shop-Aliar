import React, { useState } from 'react';
import { Send, CheckCircle2, MessageSquare, Phone, User } from 'lucide-react';

export default function ContactWaySection() {
  const [formData, setFormData] = useState({ name: '', phone: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFormData({ name: '', phone: '', message: '' });
    }, 4000);
  };

  return (
    <section className="mb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Right Head Contact Box */}
        <div className="lg:col-span-4">
          <div className="h-full bg-white rounded-card p-6 sm:p-8 border border-beauty-border-dim/40 shadow-card flex flex-col justify-center items-center text-center relative overflow-hidden group">
            <div className="w-36 h-32 mb-4 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
              <img
                src="/demo-assets/tel.png"
                alt="راه های ارتباط با ما"
                className="max-w-full max-h-full object-contain drop-shadow-md"
                onError={(e) => {
                  e.target.src = 'https://webintheme.ir/wp/beauty/wp-content/themes/beauty_shop/inc/elementor/img/tel.png';
                }}
              />
            </div>
            <h3 className="text-xl font-black text-beauty-charcoal mb-1">
              راه‌های ارتباط با ما
            </h3>
            <span className="text-xs font-semibold text-gray-400 font-sans tracking-wide">
              Contact Way’s
            </span>
            <p className="text-xs text-gray-500 mt-3 leading-relaxed max-w-xs">
              همکاران ما در بخش پشتیبانی همه روزه آماده پاسخگویی و راهنمایی شما عزیزان هستند.
            </p>
          </div>
        </div>

        {/* Left Form Box */}
        <div className="lg:col-span-8">
          <div className="h-full bg-white rounded-card p-6 sm:p-8 border border-beauty-border-dim/40 shadow-card flex flex-col justify-between">
            {/* Form Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-beauty-primary/10 text-beauty-primary flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-black text-beauty-charcoal">ارسال پیام</h4>
                <p className="text-xs text-gray-400 mt-0.5">خوشحال می‌شویم نظرات، پیشنهادات و انتقادات شما را بشنویم!</p>
              </div>
            </div>

            {/* Form */}
            {submitted ? (
              <div className="p-8 bg-emerald-50 rounded-2xl border border-emerald-200 text-center flex flex-col items-center justify-center my-auto animate-in zoom-in-95 duration-200">
                <CheckCircle2 className="w-12 h-12 text-beauty-secondary mb-2" />
                <h5 className="text-sm font-bold text-gray-800 mb-1">پیام شما با موفقیت دریافت شد</h5>
                <p className="text-xs text-gray-500">کارشناسان بیوتی‌شاپ به زودی با شما تماس خواهند گرفت.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-beauty-charcoal mb-1.5">
                      نام و نام خانوادگی
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="مثلاً: سارا احمدی"
                        className="w-full pr-10 pl-3 py-2.5 bg-beauty-background rounded-xl border border-gray-200 focus:outline-none focus:border-beauty-primary text-xs text-beauty-charcoal transition-colors"
                      />
                      <User className="w-4 h-4 text-gray-400 absolute right-3 top-3 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-beauty-charcoal mb-1.5">
                      شماره تماس
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                        className="w-full pr-10 pl-3 py-2.5 bg-beauty-background rounded-xl border border-gray-200 focus:outline-none focus:border-beauty-primary text-xs text-beauty-charcoal transition-colors font-mono"
                        dir="ltr"
                      />
                      <Phone className="w-4 h-4 text-gray-400 absolute right-3 top-3 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-beauty-charcoal mb-1.5">
                    متن پیام
                  </label>
                  <textarea
                    rows={3}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="پیام، نظر یا پرسش خود را اینجا بنویسید..."
                    className="w-full p-3 bg-beauty-background rounded-xl border border-gray-200 focus:outline-none focus:border-beauty-primary text-xs text-beauty-charcoal transition-colors resize-none"
                  ></textarea>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-beauty-primary hover:bg-beauty-primary-hover text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all hover:shadow-md"
                  >
                    <span>ارسال پیام</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
