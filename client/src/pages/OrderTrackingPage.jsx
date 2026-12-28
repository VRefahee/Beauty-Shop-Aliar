import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { trackOrder } from '../services/api';
import { formatPrice, toPersianDigits } from '../utils/formatters';
import SEO from '../components/common/SEO';
import {
  Package,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  AlertCircle,
  Loader2,
  Calendar,
  User,
  MapPin,
} from 'lucide-react';

export default function OrderTrackingPage() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [trackingCode, setTrackingCode] = useState(initialCode);
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState(null);
  const [postalData, setPostalData] = useState(null);
  const [isDirectPostal, setIsDirectPostal] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialCode) {
      handleSearch(initialCode);
    }
  }, [initialCode]);

  const handleSearch = async (codeToSearch) => {
    const code = (codeToSearch || trackingCode).trim();
    if (!code) {
      setError('لطفاً شماره سفارش یا کد رهگیری پستی را وارد نمایید.');
      return;
    }

    setLoading(true);
    setError('');
    setOrder(null);
    setPostalData(null);
    setIsDirectPostal(false);

    try {
      const res = await trackOrder(code, phone);
      if (res.success) {
        setOrder(res.order || null);
        setPostalData(res.postalData || null);
        setIsDirectPostal(Boolean(res.isDirectPostal));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'سفارشی یا مرسوله‌ای با این کد رهگیری پیدا نشد.');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    handleSearch();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <SEO title="پیگیری آنلاین سفارشات" noIndex={true} />
      {/* Search Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-beauty-border-dim/40 shadow-card text-center mb-8">
        <div className="w-16 h-16 rounded-full bg-pink-50 text-beauty-primary mx-auto flex items-center justify-center mb-4">
          <Package className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-beauty-charcoal mb-2">
          پیگیری آنلاین وضعیت سفارش
        </h1>
        <p className="text-xs sm:text-sm text-beauty-gray max-w-md mx-auto mb-6">
          کد سفارش دریافت شده پس از خرید (مثلاً <span className="font-bold font-satoshi text-beauty-primary">BTY-849102</span>) را جهت مشاهده آخرین وضعیت مرسوله وارد کنید.
        </p>

        <form onSubmit={onSubmit} className="max-w-lg mx-auto flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={trackingCode}
            onChange={(e) => setTrackingCode(e.target.value)}
            placeholder="کد رهگیری (مثلاً BTY-849102)..."
            className="flex-1 bg-beauty-bg border border-gray-200 rounded-2xl px-4 py-3 text-xs sm:text-sm focus:outline-none focus:border-beauty-primary uppercase"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-beauty-primary hover:bg-beauty-primary-dark text-white font-bold text-xs sm:text-sm px-8 py-3 rounded-btn shadow-glow-primary transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>رهگیری سفارش</span>
              </>
            )}
          </button>
        </form>

        {/* Error Message */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-2xl flex items-center justify-center gap-2 max-w-lg mx-auto shadow-sm">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Official Postal Tracking Card (api.ir Live Web Service) */}
      {postalData && (
        <div className="mb-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-emerald-200 shadow-xl relative overflow-hidden">
            {/* Top decorative header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-beauty-charcoal">
                      رهگیری زنده مرسوله در شرکت ملی پست
                    </h3>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span className={`w-2 h-2 rounded-full ${postalData.isLive ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`}></span>
                      {postalData.isLive ? 'استعلام زنده شرکت ملی پست (api.ir)' : 'وب‌سرویس پستی api.ir'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    شماره بارکد پستی ۲۴ رقمی: <span className="font-bold font-satoshi text-beauty-primary tracking-wider" dir="ltr">{postalData.trackingCode}</span>
                  </p>
                </div>
              </div>

              <a
                href={`https://tracking.post.ir/`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5"
              >
                <span>مشاهده در سامانه رسمی پست</span>
                <span dir="ltr">↗</span>
              </a>
            </div>

            {/* Postal Info 4-grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-6">
              <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
                <span className="text-[11px] font-semibold text-gray-400 block mb-1">مبدا و باجه قبول:</span>
                <span className="text-xs font-black text-beauty-charcoal block leading-relaxed">{postalData.sourcePostOffice || postalData.source}</span>
                <span className="text-[10px] text-gray-500 block mt-1">شهر مبدا: {postalData.source}</span>
              </div>

              <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
                <span className="text-[11px] font-semibold text-gray-400 block mb-1">مقصد نهایی:</span>
                <span className="text-xs font-black text-beauty-charcoal block leading-relaxed">{postalData.destination}</span>
                {postalData.destinationPostalCode && (
                  <span className="text-[10px] text-gray-500 block mt-1">کد پستی: {toPersianDigits(postalData.destinationPostalCode)}</span>
                )}
              </div>

              <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
                <span className="text-[11px] font-semibold text-gray-400 block mb-1">مشخصات ارسال:</span>
                <span className="text-xs font-black text-beauty-charcoal block">سرویس {postalData.postType}</span>
                <span className="text-[10px] text-gray-500 block mt-1">وزن مرسوله: {toPersianDigits(postalData.weight)}</span>
              </div>

              <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
                <span className="text-[11px] font-semibold text-gray-400 block mb-1">فرستنده و گیرنده:</span>
                <span className="text-xs font-black text-beauty-charcoal block truncate">از: {postalData.senderName}</span>
                <span className="text-[10px] text-gray-600 block mt-1 truncate">به: {postalData.receiverName || 'مشتری گرامی'}</span>
              </div>
            </div>

            {/* Postal Journey Timeline */}
            <div className="pt-4 border-t border-gray-100">
              <h4 className="text-xs font-black text-beauty-charcoal mb-4 flex items-center gap-2">
                <span>رویدادهای ثبتی سیر مرسوله پستی:</span>
              </h4>

              <div className="relative border-r-2 border-emerald-200 pr-5 mr-3 space-y-6">
                {postalData.details?.map((step, idx) => (
                  <div key={idx} className="relative">
                    <div className="absolute -right-[27px] top-1 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[9px] shadow-sm">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-beauty-charcoal">{step.status}</span>
                        {step.location && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 font-medium">
                            {step.location}
                          </span>
                        )}
                      </div>
                      {step.description && (
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">{step.description}</p>
                      )}
                      <div className="flex items-center gap-3 text-[10px] text-gray-400 mt-1.5 font-sans">
                        <span>{toPersianDigits(step.date)}</span>
                        {step.time && <span>ساعت {toPersianDigits(step.time)}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Internal Order Result Details */}
      {order && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          {/* Status Banner */}
          <div className="bg-gradient-to-r from-beauty-primary to-beauty-primary-dark text-white rounded-3xl p-6 shadow-glow-primary flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-xs text-pink-100">شماره سفارش فروشگاه آیلار:</span>
              <h3 className="text-xl font-black font-satoshi" dir="ltr">{order.trackingCode}</h3>
              <span className="text-xs mt-1 inline-block bg-white/20 px-3 py-1 rounded-full font-bold">
                وضعیت: {order.status === 'shipped' ? 'تحویل به شرکت پست' : order.status === 'processing' ? 'در حال آماده‌سازی در انبار' : 'ثبت‌شده'}
              </span>
            </div>

            {order.postTrackingNumber && (
              <div className="text-right sm:text-left bg-white/10 p-3 rounded-2xl border border-white/20">
                <span className="text-[11px] text-pink-100 block">کد مرسوله پستی:</span>
                <span className="font-bold font-satoshi text-sm" dir="ltr">{order.postTrackingNumber}</span>
              </div>
            )}
          </div>

          {/* Timeline Progress in Store */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-beauty-border-dim/40 shadow-card">
            <h3 className="font-black text-sm text-beauty-charcoal mb-6">مراحل آماده‌سازی و ارسال در فروشگاه آیلار</h3>

            <div className="relative border-r-2 border-pink-100 pr-6 mr-3 space-y-8">
              {order.timeline?.map((step, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -right-[31px] top-1 w-5 h-5 rounded-full bg-beauty-primary text-white flex items-center justify-center text-[10px]">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-beauty-charcoal">{step.title}</h4>
                    <p className="text-xs text-beauty-gray mt-0.5">{step.description}</p>
                    <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-1">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(step.date).toLocaleDateString('fa-IR')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Customer & Items Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-beauty-border-dim/40 shadow-card space-y-3">
              <h4 className="font-bold text-sm text-beauty-charcoal pb-2 border-b border-gray-100">
                مشخصات تحویل‌گیرنده
              </h4>
              <div className="text-xs space-y-2 text-beauty-gray">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-beauty-primary" />
                  <span>{order.customer.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-beauty-primary" />
                  <span>{order.customer.address}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-beauty-border-dim/40 shadow-card space-y-3">
              <h4 className="font-bold text-sm text-beauty-charcoal pb-2 border-b border-gray-100">
                اقلام خریداری شده
              </h4>
              <div className="space-y-2 divide-y divide-gray-50">
                {order.items?.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-xs pt-2">
                    <span className="font-bold text-beauty-charcoal">
                      {item.nameFa} ({toPersianDigits(item.quantity)} عدد)
                    </span>
                    <span className="text-beauty-primary font-bold">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-black">
                <span>مبلغ نهایی پرداختی:</span>
                <span className="text-beauty-primary text-sm">{formatPrice(order.finalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
