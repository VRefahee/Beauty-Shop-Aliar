import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Save, 
  Check, 
  Store, 
  Phone, 
  Mail, 
  MapPin, 
  Image, 
  Download, 
  ShieldCheck, 
  FileText,
  Smartphone,
  Monitor,
  Share2,
  Globe,
  Copy,
  ExternalLink,
  Truck,
  CreditCard,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { getSettings, adminGetSettings, adminUpdateSettings, testTorobpayOAuth } from '../../services/api';
import { useCartStore } from '../../store/useCartStore';

export default function AdminSettingsPage() {
  const [formData, setFormData] = useState({
    storeName: 'سلورا بیوتی',
    storeSubtitle: 'فروشگاه لوازم آرایشی، بهداشتی و مراقبت از پوست',
    phone: '09914226416',
    phone2: '',
    email: 'aylarqnbry48@gmail.com',
    rubika: '@selurabeauty',
    instagram: 'selura.beauty',
    telegram: '@selurabeauty',
    address: '',
    showAddress: false,
    logo: '/demo-assets/logo.png',
    footerText: 'فروشگاه لوازم آرایشی ما با هدف ارائه محصولات باکیفیت و اورجینال در حوزه زیبایی و سلامت تاسیس شده است. ما به دنبال ایجاد تجربه‌ای دلپذیر و رضایت‌بخش برای مشتریان خود هستیم، و با ارائه محصولاتی از برندهای معتبر و محبوب جهانی، به نیازهای مختلف شما پاسخ می‌دهیم.',
    copyrightText: 'تمامی حقوق این وبسایت متعلق به فروشگاه لوازم آرایشی و بهداشتی سلورا بیوتی می باشد.',
    appWindowsUrl: '#',
    appMacUrl: '#',
    appAndroidUrl: '#',
    appIosUrl: '#',
    enamadUrl: '#',
    enamadImg: '/demo-assets/enamad.png',
    samandehiUrl: '#',
    samandehiImg: '/demo-assets/samandehi.png',
    siteUrl: 'https://selurabeauty.ir',
    googleSiteVerification: '',
    metaDescription: 'فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی - خرید آنلاین انواع لوازم آرایشی، مراقبت پوست و مو اورجینال با ضمانت اصالت کالا و ارسال سریع به سراسر کشور.',
    shippingFee: 160000,
    freeShippingThreshold: 1500000,
    metaKeywords: 'لوازم آرایشی, مراقبت پوست, مراقبت مو, سلورا بیوتی, خرید لوازم آرایشی اصل, کرم پودر, ریمل, رژ لب, ضد آفتاب',
    torobpayEnabled: true,
    torobpayBaseUrl: 'https://cpg.torobpay.com',
    torobpayClientId: '',
    torobpayClientSecret: '',
    torobpayUsername: '',
    torobpayPassword: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  const [copiedSitemap, setCopiedSitemap] = useState(false);
  const [testingTorobpay, setTestingTorobpay] = useState(false);
  const [torobpayTestResult, setTorobpayTestResult] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        let res;
        try {
          res = await adminGetSettings();
        } catch {
          res = await getSettings();
        }
        if (res.settings) {
          setFormData((prev) => ({
            ...prev,
            ...res.settings,
          }));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleTestTorobpay = async () => {
    setTestingTorobpay(true);
    setTorobpayTestResult(null);
    try {
      await adminUpdateSettings(formData);
      const res = await testTorobpayOAuth();
      setTorobpayTestResult({
        success: true,
        isSandbox: res.isSandbox,
        message: res.isSandbox
          ? 'درگاه ترب‌پی در حالت آزمایشی (Sandbox) فعال است. جهت اتصال به محیط عملیاتی، ۴ مشخصه مرچنت را وارد و ذخیره کنید.'
          : 'اتصال به سرور اصلی ترب‌پی (cpg.torobpay.com) و دریافت توکن JWT با موفقیت انجام شد!',
      });
    } catch (err) {
      setTorobpayTestResult({
        success: false,
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.user_message ||
          'خطا در احراز هویت مرچنت با سرور ترب‌پی.',
      });
    } finally {
      setTestingTorobpay(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminUpdateSettings(formData);
      useCartStore.getState().setShippingConfig({
        shippingFee: Number(formData.shippingFee),
        freeShippingThreshold: Number(formData.freeShippingThreshold),
      });
      setFeedback({ message: 'تمامی تنظیمات سایت و هزینه ارسال با موفقیت ذخیره شد.', type: 'success' });
      setTimeout(() => setFeedback({ message: '', type: '' }), 4000);
    } catch (err) {
      alert('خطا در ذخیره تنظیمات: ' + (err.response?.data?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl pb-12">
      <div>
        <h1 className="text-2xl font-black text-gray-800">تنظیمات اولیه و فوتر سایت</h1>
        <p className="text-xs text-gray-500 mt-1">
          ویرایش تمامی مشخصات عمومی فروشگاه، اطلاعات تماس، بیوگرافی فوتر، لینک‌های دانلود نرم‌افزار، مجوزها و کپی‌رایت
        </p>
      </div>

      {feedback.message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-2xl flex items-center gap-2 shadow-xs">
          <Check className="w-4 h-4" />
          <span>{feedback.message}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center text-gray-400 text-xs font-bold">
          در حال بارگذاری تنظیمات...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 text-xs font-medium">
          
          {/* SECTION 1: General & Brand */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-sm font-black text-gray-800 pb-3 border-b border-gray-100">
              <Store className="w-4 h-4 text-[#EA3788]" />
              <span>۱. مشخصات کلی فروشگاه و لوگو</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 font-bold mb-1.5">نام فروشگاه *</label>
                <input
                  type="text"
                  value={formData.storeName}
                  onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">شعار / زیرعنوان فروشگاه</label>
                <input
                  type="text"
                  value={formData.storeSubtitle}
                  onChange={(e) => setFormData({ ...formData, storeSubtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1.5 flex items-center gap-1.5">
                <Image className="w-3.5 h-3.5 text-gray-400" />
                <span>آدرس تصویر لوگو سایت</span>
              </label>
              <input
                type="text"
                value={formData.logo}
                onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr"
              />
            </div>
          </div>

          {/* SECTION 2: Footer Contact & Location */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-sm font-black text-gray-800 pb-3 border-b border-gray-100">
              <Phone className="w-4 h-4 text-[#0CC7A1]" />
              <span>۲. اطلاعات تماس و آدرس در فوتر</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-gray-700 font-bold mb-1.5">شماره تماس اصلی ۱ *</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="021 674 2324"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#0CC7A1] focus:bg-white text-left dir-ltr font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">شماره تماس ۲ (موبایل پشتیبانی)</label>
                <input
                  type="text"
                  value={formData.phone2}
                  onChange={(e) => setFormData({ ...formData, phone2: e.target.value })}
                  placeholder="0917 111 1010"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#0CC7A1] focus:bg-white text-left dir-ltr font-mono"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">ایمیل رسمی پشتیبانی</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="beautyshop@info.com"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#0CC7A1] focus:bg-white text-left dir-ltr font-mono"
                />
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between p-3.5 bg-gray-50/80 rounded-2xl border border-gray-200">
                <div>
                  <span className="text-xs font-bold text-gray-800 block">نمایش آدرس فیزیکی در سایت (فوتر و تماس با ما)</span>
                  <span className="text-[11px] text-gray-500">
                    {formData.showAddress ? 'آدرس در فوتر و صفحه تماس با ما نمایش داده می‌شود.' : 'آدرس خاموش است و در سایت نمایش داده نمی‌شود.'}
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!formData.showAddress}
                    onChange={(e) => setFormData({ ...formData, showAddress: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0CC7A1]"></div>
                </label>
              </div>

              {formData.showAddress && (
                <div>
                  <label className="block text-gray-700 font-bold mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0CC7A1]" />
                    <span>آدرس کامل فیزیکی فروشگاه</span>
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="آدرس دقیق فروشگاه یا دفتر مرکزی..."
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#0CC7A1] focus:bg-white leading-relaxed text-xs font-medium"
                  />
                </div>
              )}
            </div>
          </div>

          {/* SECTION 3: Social Media & Messengers */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-sm font-black text-gray-800 pb-3 border-b border-gray-100">
              <Share2 className="w-4 h-4 text-[#EA3788]" />
              <span>۳. شبکه‌های اجتماعی و پیام‌رسان‌ها (پشتیبانی و فروش)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-gray-700 font-bold mb-1.5">اینستاگرام (Instagram)</label>
                <input
                  type="text"
                  value={formData.instagram || ''}
                  onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                  placeholder="selura.beauty"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr font-mono"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">تلگرام (Telegram)</label>
                <input
                  type="text"
                  value={formData.telegram || ''}
                  onChange={(e) => setFormData({ ...formData, telegram: e.target.value })}
                  placeholder="@selurabeauty"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr font-mono"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">روبیکا (Rubika)</label>
                <input
                  type="text"
                  value={formData.rubika || ''}
                  onChange={(e) => setFormData({ ...formData, rubika: e.target.value })}
                  placeholder="@selurabeauty"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr font-mono"
                />
              </div>
            </div>
          </div>

          {/* SECTION 4: Footer Bio & Copyright */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-sm font-black text-gray-800 pb-3 border-b border-gray-100">
              <FileText className="w-4 h-4 text-[#EA3788]" />
              <span>۴. متن معرفی و کپی‌رایت فوتر</span>
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1.5">متن بیوگرافی و معرفی فروشگاه در فوتر</label>
              <textarea
                rows="3"
                value={formData.footerText}
                onChange={(e) => setFormData({ ...formData, footerText: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white leading-relaxed"
              ></textarea>
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1.5">متن قانون نشر و کپی‌رایت انتهای فوتر</label>
              <input
                type="text"
                value={formData.copyrightText}
                onChange={(e) => setFormData({ ...formData, copyrightText: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
              />
            </div>
          </div>

          {/* SECTION 5: App Download Links */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-sm font-black text-gray-800 pb-3 border-b border-gray-100">
              <Download className="w-4 h-4 text-[#0CC7A1]" />
              <span>۵. لینک‌های بخش «دانلود اپلیکیشن» فوتر</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                <div className="flex items-center gap-2 font-bold text-gray-700">
                  <Monitor className="w-4 h-4 text-gray-500" />
                  <span>نسخه دسکتاپ (Desktop)</span>
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">لینک دانلود ویندوز (Windows)</label>
                  <input
                    type="text"
                    value={formData.appWindowsUrl}
                    onChange={(e) => setFormData({ ...formData, appWindowsUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-left dir-ltr"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">لینک دانلود مک (Mac)</label>
                  <input
                    type="text"
                    value={formData.appMacUrl}
                    onChange={(e) => setFormData({ ...formData, appMacUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-left dir-ltr"
                  />
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                <div className="flex items-center gap-2 font-bold text-gray-700">
                  <Smartphone className="w-4 h-4 text-gray-500" />
                  <span>نسخه موبایل (Mobile)</span>
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">لینک دانلود اندروید (Android)</label>
                  <input
                    type="text"
                    value={formData.appAndroidUrl}
                    onChange={(e) => setFormData({ ...formData, appAndroidUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-left dir-ltr"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">لینک دانلود iOS</label>
                  <input
                    type="text"
                    value={formData.appIosUrl}
                    onChange={(e) => setFormData({ ...formData, appIosUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-left dir-ltr"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 6: Licenses & Enamad */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-sm font-black text-gray-800 pb-3 border-b border-gray-100">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>۶. مجوزها و نمادهای الکترونیکی (Licenses)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                <div className="font-bold text-gray-800">نماد اینماد (Enamad)</div>
                <div>
                  <label className="block text-gray-600 mb-1">لینک اعتبارسنجی اینماد</label>
                  <input
                    type="text"
                    value={formData.enamadUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.includes('<a') || val.includes('href=')) {
                        const hrefMatch = val.match(/href=['"]([^'"]+)['"]/i);
                        const srcMatch = val.match(/src=['"]([^'"]+)['"]/i);
                        const codeMatch = val.match(/code=['"]([^'"]+)['"]/i);
                        setFormData((prev) => ({
                          ...prev,
                          enamadUrl: hrefMatch ? hrefMatch[1] : val,
                          enamadImg: srcMatch ? srcMatch[1] : prev.enamadImg,
                          enamadCode: codeMatch ? codeMatch[1] : prev.enamadCode,
                        }));
                      } else {
                        setFormData({ ...formData, enamadUrl: val });
                      }
                    }}
                    placeholder="https://trustseal.enamad.ir/?id=...&Code=..."
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-left dir-ltr"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">تصویر آیکون اینماد</label>
                  <input
                    type="text"
                    value={formData.enamadImg}
                    onChange={(e) => setFormData({ ...formData, enamadImg: e.target.value })}
                    placeholder="https://trustseal.enamad.ir/logo.aspx?id=...&Code=..."
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-left dir-ltr"
                  />
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                <div className="font-bold text-gray-800">نشان ساماندهی (Samandehi)</div>
                <div>
                  <label className="block text-gray-600 mb-1">لینک اعتبارسنجی ساماندهی</label>
                  <input
                    type="text"
                    value={formData.samandehiUrl}
                    onChange={(e) => setFormData({ ...formData, samandehiUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-left dir-ltr"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">تصویر آیکون ساماندهی</label>
                  <input
                    type="text"
                    value={formData.samandehiImg}
                    onChange={(e) => setFormData({ ...formData, samandehiImg: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-left dir-ltr"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 7: SEO & Google Search Console */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2 text-sm font-black text-gray-800">
                <Globe className="w-4 h-4 text-[#EA3788]" />
                <span>۷. سئو، نقشه سایت و اتصال به گوگل سرچ کنسول (Google Search Console)</span>
              </div>
              <span className="text-[10px] font-bold bg-pink-50 text-beauty-primary px-2.5 py-1 rounded-full">
                ویژه سئو تکنیکال
              </span>
            </div>

            {/* Quick Sitemaps & Robots Links info box */}
            <div className="p-4 bg-gradient-to-r from-pink-50/60 to-purple-50/40 rounded-2xl border border-pink-100/80 space-y-3">
              <div className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                <span>📌 لینک‌های آماده جهت ثبت در گوگل سرچ کنسول:</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-white p-3 rounded-xl border border-pink-200/60 flex items-center justify-between">
                  <div className="overflow-hidden">
                    <span className="text-[11px] text-gray-500 block font-medium">نقشه سایت پویا (Sitemap XML):</span>
                    <span className="font-mono text-xs font-bold text-beauty-primary truncate block dir-ltr text-left">
                      {formData.siteUrl || window.location.origin}/sitemap.xml
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const sitemapUrl = `${formData.siteUrl || window.location.origin}/sitemap.xml`;
                      navigator.clipboard.writeText(sitemapUrl);
                      setCopiedSitemap(true);
                      setTimeout(() => setCopiedSitemap(false), 2500);
                    }}
                    className="shrink-0 p-2 text-gray-600 hover:text-beauty-primary hover:bg-pink-50 rounded-lg transition-all"
                    title="کپی لینک نقشه سایت"
                  >
                    {copiedSitemap ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <div className="bg-white p-3 rounded-xl border border-pink-200/60 flex items-center justify-between">
                  <div className="overflow-hidden">
                    <span className="text-[11px] text-gray-500 block font-medium">فایل دستورالعمل ربات‌ها (Robots.txt):</span>
                    <span className="font-mono text-xs font-bold text-gray-700 truncate block dir-ltr text-left">
                      {formData.siteUrl || window.location.origin}/robots.txt
                    </span>
                  </div>
                  <a
                    href={`${formData.siteUrl || window.location.origin}/robots.txt`}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 p-2 text-gray-600 hover:text-beauty-primary hover:bg-pink-50 rounded-lg transition-all"
                    title="مشاهده robots.txt"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                💡 در پنل گوگل سرچ کنسول وارد بخش <strong>Sitemaps</strong> شده و عبارت <code className="bg-white px-1.5 py-0.5 rounded text-pink-600 font-mono">sitemap.xml</code> را وارد کرده و دکمه Submit را بزنید.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  دامنه اصلی سایت (Site URL) <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  value={formData.siteUrl || ''}
                  onChange={(e) => setFormData({ ...formData, siteUrl: e.target.value })}
                  placeholder="https://selurabeauty.ir"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr font-mono text-xs"
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  دقیقاً آدرس دامنه‌ای که در سرچ کنسول ثبت کرده‌اید را با پروتکل https وارد کنید (بدون اسلش انتها).
                </span>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  کد تأیید مالکیت گوگل (Google Site Verification Token)
                </label>
                <input
                  type="text"
                  value={formData.googleSiteVerification || ''}
                  onChange={(e) => {
                    let val = e.target.value;
                    const match = val.match(/content=["']([^"']+)["']/);
                    if (match) val = match[1];
                    setFormData({ ...formData, googleSiteVerification: val });
                  }}
                  placeholder="مثال: abcdef1234567890 یا کل تگ meta"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr font-mono text-xs"
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  اگر تأیید سرچ کنسول را با تگ HTML انجام می‌دهید، کد یا متن تگ را اینجا پیست کنید تا بلافاصله روی سایت اعمال شود.
                </span>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  توضیحات پیش‌فرض متای سایت (Meta Description)
                </label>
                <textarea
                  rows="2"
                  value={formData.metaDescription || ''}
                  onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })}
                  placeholder="توضیحات جذاب و سئومحور فروشگاه جهت نمایش در نتایج گوگل (حداکثر ۱۶۰ کاراکتر)"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white leading-relaxed text-xs"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  کلمات کلیدی اصلی فروشگاه (Meta Keywords)
                </label>
                <input
                  type="text"
                  value={formData.metaKeywords || ''}
                  onChange={(e) => setFormData({ ...formData, metaKeywords: e.target.value })}
                  placeholder="کلمات کلیدی با ویرگول فارسی یا انگلیسی جدا شوند"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-xs"
                />
              </div>
            </div>
          </div>

          {/* SECTION 8: Shipping Settings */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-sm font-black text-gray-800 pb-3 border-b border-gray-100">
              <Truck className="w-4 h-4 text-[#0CC7A1]" />
              <span>۸. تنظیمات هزینه ارسال و حمل و نقل (Shipping)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  هزینه ارسال پستی (تومان) *
                </label>
                <input
                  type="number"
                  value={formData.shippingFee ?? 160000}
                  onChange={(e) => setFormData({ ...formData, shippingFee: Number(e.target.value) })}
                  placeholder="160000"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#0CC7A1] focus:bg-white text-left dir-ltr font-mono"
                  min="0"
                  required
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  هزینه ثابت ارسال برای سفارشهایی که مشمول ارسال رایگان نمی‌شوند.
                </span>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  حد آستانه ارسال رایگان (تومان) *
                </label>
                <input
                  type="number"
                  value={formData.freeShippingThreshold ?? 1500000}
                  onChange={(e) => setFormData({ ...formData, freeShippingThreshold: Number(e.target.value) })}
                  placeholder="1500000"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#0CC7A1] focus:bg-white text-left dir-ltr font-mono"
                  min="0"
                  required
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  خریدهای بالاتر از این مبلغ ارسال رایگان دارند.
                </span>
              </div>
            </div>

            <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-2xl text-[11px] text-blue-700 leading-relaxed">
              📦 <strong>نکته:</strong> پس از ذخیره تنظیمات، هزینه ارسال جدید در سبد خرید به‌صورت خودکار اعمال می‌شود.
            </div>
          </div>

          {/* SECTION 9: TorobPay Credit Payment Gateway (CPG) Settings */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2 text-sm font-black text-gray-800">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span>۹. تنظیمات درگاه خرید اعتباری ترب‌پی (TorobPay CPG)</span>
              </div>
              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                خرید اقساطی ۴ قسطه
              </span>
            </div>

            <div className="flex items-center justify-between p-3.5 bg-emerald-50/50 rounded-2xl border border-emerald-200/70">
              <div>
                <span className="text-xs font-bold text-gray-800 block">
                  فعال‌سازی درگاه خرید اعتباری ترب‌پی در صفحه تسویه‌حساب (Checkout)
                </span>
                <span className="text-[11px] text-gray-500">
                  {formData.torobpayEnabled
                    ? 'گزینه خرید اقساطی با ترب‌پی پس از استعلام صلاحیت (eligible) به کاربران نمایش داده می‌شود.'
                    : 'درگاه خرید اعتباری ترب‌پی غیرفعال است.'}
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.torobpayEnabled !== false}
                  onChange={(e) =>
                    setFormData({ ...formData, torobpayEnabled: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1.5">
                آدرس پایه وب‌سرویس ترب‌پی (Base URL)
              </label>
              <input
                type="url"
                value={formData.torobpayBaseUrl || 'https://cpg.torobpay.com'}
                onChange={(e) =>
                  setFormData({ ...formData, torobpayBaseUrl: e.target.value })
                }
                placeholder="https://cpg.torobpay.com"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:bg-white text-left dir-ltr font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  شناسه کلاینت (Client ID - هدر Basic)
                </label>
                <input
                  type="text"
                  value={formData.torobpayClientId || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, torobpayClientId: e.target.value })
                  }
                  placeholder="client_id"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:bg-white text-left dir-ltr font-mono"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  کلید محرمانه کلاینت (Client Secret - هدر Basic)
                </label>
                <input
                  type="password"
                  value={formData.torobpayClientSecret || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, torobpayClientSecret: e.target.value })
                  }
                  placeholder="client_secret"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:bg-white text-left dir-ltr font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  نام کاربری مرچنت (Username - بدنه OAuth)
                </label>
                <input
                  type="text"
                  value={formData.torobpayUsername || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, torobpayUsername: e.target.value })
                  }
                  placeholder="username"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:bg-white text-left dir-ltr font-mono"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  رمز عبور مرچنت (Password - بدنه OAuth)
                </label>
                <input
                  type="password"
                  value={formData.torobpayPassword || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, torobpayPassword: e.target.value })
                  }
                  placeholder="password"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:bg-white text-left dir-ltr font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
              <span className="text-[11px] text-gray-500">
                💡 در صورت خالی بودن مشخصات فوق، سامانه به‌صورت خودکار در حالت شبیه‌ساز آزمایشی (Sandbox) ترب‌پی عمل می‌کند.
              </span>
              <button
                type="button"
                onClick={handleTestTorobpay}
                disabled={testingTorobpay}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50"
              >
                {testingTorobpay ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>تست احراز هویت و توکن OAuth ترب‌پی</span>
              </button>
            </div>

            {torobpayTestResult && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 ${
                  torobpayTestResult.success
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border border-rose-200 text-rose-700'
                }`}
              >
                {torobpayTestResult.success ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{torobpayTestResult.message}</span>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-2 flex justify-end sticky bottom-4 z-20">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold rounded-2xl shadow-xl shadow-pink-500/25 flex items-center gap-2 transition-all active:scale-98 disabled:opacity-50 text-sm"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'در حال ذخیره اطلاعات...' : 'ذخیره تمامی تنظیمات فوتر و سایت'}</span>
            </button>
          </div>

        </form>
      )}
    </div>
  );
}
