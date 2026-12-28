import React, { useState, useEffect } from 'react';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle, MessageCircle } from 'lucide-react';
import { getSettings } from '../services/api';
import { toPersianDigits } from '../utils/formatters';
import SEO from '../components/common/SEO';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [settings, setSettings] = useState({
    phone: '09914226416',
    email: 'aylarqnbry48@gmail.com',
    rubika: '@selurabeauty',
    instagram: 'selura.beauty',
    telegram: '@selurabeauty',
    address: 'تهران، خیابان ولیعصر، بالاتر از میدان ونک، خیابان میرداماد، پلاک ۱۵۵، طبقه اول',
  });

  useEffect(() => {
    getSettings()
      .then((res) => {
        if (res?.settings) {
          setSettings((prev) => ({ ...prev, ...res.settings }));
        }
      })
      .catch((err) => console.error('Failed to load settings in ContactPage:', err));
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <SEO
        title="تماس با ما و مشاوره تخصصی | فروشگاه سلورا بیوتی"
        description="راه‌های ارتباطی با فروشگاه اینترنتی سلورا بیوتی، مشاوره تخصصی پوست و مو، آدرس و شماره تلفن پشتیبانی مشتریان."
        canonical="https://selurabeauty.ir/contact"
        keywords="تماس با سلورا بیوتی, پشتیبانی سلورا بیوتی, مشاوره خرید لوازم آرایشی, تلفن سلورا بیوتی"
      />
      <div className="text-center max-w-xl mx-auto mb-12">
        <h1 className="text-2xl sm:text-3xl font-black text-beauty-charcoal mb-2">
          تماس با مشاوران بیوتی‌شاپ
        </h1>
        <p className="text-xs sm:text-sm text-beauty-gray">
          مشاوران پوست و زیبایی ما آماده پاسخگویی به سوالات، پیگیری سفارشات و راهنمایی شما هستند.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Contact Info Cards */}
        <div className="space-y-4">
          {settings.showAddress && settings.address && (
            <div className="bg-white rounded-3xl p-6 border border-beauty-border-dim/40 shadow-card flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-pink-50 text-beauty-primary flex items-center justify-center shrink-0">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-beauty-charcoal mb-1">آدرس فروشگاه مرکزی:</h4>
                <p className="text-xs text-beauty-gray leading-relaxed">
                  {settings.address}
                </p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-3xl p-6 border border-beauty-border-dim/40 shadow-card flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-beauty-secondary-dark flex items-center justify-center shrink-0">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-beauty-charcoal mb-1">شماره تماس و پشتیبانی:</h4>
              <p className="text-xs text-beauty-gray">
                <a href={`tel:${(settings.phone || '09914226416').replace(/\s+/g, '')}`} className="font-bold text-gray-800 hover:text-beauty-primary text-sm font-sans block mb-1" dir="ltr">
                  {toPersianDigits(settings.phone || '0991 422 6416')}
                </a>
                <span className="text-[11px] text-gray-500">پاسخگویی سریع و راهنمایی خرید</span>
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-beauty-border-dim/40 shadow-card flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-pink-50 text-beauty-primary flex items-center justify-center shrink-0">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-beauty-charcoal mb-1">ایمیل رسمی:</h4>
              <p className="text-xs text-beauty-gray">
                <a href={`mailto:${settings.email || 'aylarqnbry48@gmail.com'}`} className="text-gray-700 hover:text-beauty-primary font-mono text-xs" dir="ltr">
                  {settings.email || 'aylarqnbry48@gmail.com'}
                </a>
              </p>
            </div>
          </div>

          {/* Social Media & Messengers Card */}
          <div className="bg-white rounded-3xl p-6 border border-beauty-border-dim/40 shadow-card">
            <h4 className="text-sm font-bold text-beauty-charcoal mb-3 flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-beauty-primary" />
              <span>شبکه‌های اجتماعی و پیام‌رسان‌ها:</span>
            </h4>
            <div className="space-y-2.5 text-xs">
              {settings.instagram && (
                <a
                  href={`https://instagram.com/${settings.instagram.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-pink-50/70 hover:bg-pink-100/80 text-pink-700 transition-colors"
                >
                  <span className="font-bold flex items-center gap-2">
                    <svg className="w-4 h-4 text-[#EA3788]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                    </svg>
                    <span>اینستاگرام:</span>
                  </span>
                  <span className="font-mono text-[11px]" dir="ltr">{settings.instagram}</span>
                </a>
              )}
              {settings.telegram && (
                <a
                  href={`https://t.me/${settings.telegram.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-sky-50/70 hover:bg-sky-100/80 text-sky-700 transition-colors"
                >
                  <span className="font-bold flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#229ED9]" />
                    <span>تلگرام:</span>
                  </span>
                  <span className="font-mono text-[11px]" dir="ltr">{settings.telegram}</span>
                </a>
              )}
              {settings.rubika && (
                <a
                  href={`https://rubika.ir/${settings.rubika.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-purple-50/70 hover:bg-purple-100/80 text-purple-700 transition-colors"
                >
                  <span className="font-bold flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px] font-bold">R</span>
                    <span>روبیکا:</span>
                  </span>
                  <span className="font-mono text-[11px]" dir="ltr">{settings.rubika}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-10 border border-beauty-border-dim/40 shadow-card">
          <h3 className="text-lg font-black text-beauty-charcoal mb-6">ارسال پیام یا درخواست مشاوره</h3>

          {submitted ? (
            <div className="p-8 text-center bg-pink-50 rounded-2xl border border-pink-200">
              <CheckCircle className="w-12 h-12 text-beauty-secondary mx-auto mb-3" />
              <h4 className="text-base font-bold text-beauty-charcoal mb-1">پیام شما با موفقیت دریافت شد!</h4>
              <p className="text-xs text-gray-600">
                کارشناسان زیبایی ما در اسرع وقت با شما تماس خواهند گرفت.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-beauty-charcoal block mb-1.5">نام و نام خانوادگی:</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: مریم محمدی"
                    className="w-full bg-beauty-bg border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-beauty-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-beauty-charcoal block mb-1.5">شماره همراه:</label>
                  <input
                    type="tel"
                    required
                    placeholder="09123456789"
                    className="w-full bg-beauty-bg border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-beauty-primary"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-beauty-charcoal block mb-1.5">موضوع پیام:</label>
                <select className="w-full bg-beauty-bg border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-beauty-primary">
                  <option>مشاوره خرید محصولات پوست و مو</option>
                  <option>پیگیری وضعیت سفارش و مرسوله</option>
                  <option>پیشنهادات و انتقادات</option>
                  <option>همکاری و نمایندگی</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-beauty-charcoal block mb-1.5">متن پیام:</label>
                <textarea
                  rows="4"
                  required
                  placeholder="پیام یا سوال خود را اینجا بنویسید..."
                  className="w-full bg-beauty-bg border border-gray-200 rounded-xl p-4 text-xs focus:outline-none focus:border-beauty-primary resize-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 bg-beauty-primary hover:bg-beauty-primary-dark text-white text-xs font-bold px-8 py-3 rounded-btn shadow-glow-primary transition-all"
              >
                <Send className="w-4 h-4" />
                <span>ارسال پیام</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
