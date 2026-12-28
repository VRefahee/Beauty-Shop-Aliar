import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { verifyBitpayPayment, verifyTorobpayPayment } from '../services/api';
import { useCartStore } from '../store/useCartStore';
import { formatPrice } from '../utils/formatters';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ShoppingBag,
  ArrowLeft,
  CreditCard,
  Receipt,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';

export default function PaymentResultPage() {
  const [searchParams] = useSearchParams();
  // BitPay parameters
  const transId = searchParams.get('trans_id') || searchParams.get('transId');
  const idGet = searchParams.get('id_get') || searchParams.get('idGet');

  // TorobPay CPG parameters (Page 14: transactionId, state, amount, paymentToken)
  const gateway = searchParams.get('gateway') || '';
  const transactionId =
    searchParams.get('transactionId') || searchParams.get('transaction_id') || '';
  const state = searchParams.get('state') || '';
  const amount = searchParams.get('amount') || '';
  const paymentToken =
    searchParams.get('paymentToken') || searchParams.get('payment_token') || '';

  const isTorobpay =
    gateway === 'torobpay' || Boolean(transactionId || paymentToken || state);

  const { clearCart } = useCartStore();

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function verify() {
      // 1. TorobPay CPG Verification & Settlement Flow
      if (isTorobpay) {
        try {
          const data = await verifyTorobpayPayment({
            transactionId,
            paymentToken,
            state,
            amount,
            autoSettle: true,
          });
          if (data.success || data.successful) {
            setResult(data);
            clearCart();
          } else {
            setResult(data);
            setErrorMsg(
              data.message ||
                data.error?.user_message ||
                'پرداخت در درگاه خرید اعتباری ترب‌پی تایید نگردید.'
            );
          }
        } catch (err) {
          const errData = err.response?.data;
          if (errData?.order || errData?.trackingCode) {
            setResult(errData);
          }
          setErrorMsg(
            errData?.message ||
              errData?.error?.user_message ||
              'پرداخت در درگاه خرید اعتباری ترب‌پی انجام نشد یا لغو گردید.'
          );
        } finally {
          setLoading(false);
        }
        return;
      }

      // 2. BitPay / Shaparak Verification Flow (trans_id & id_get)
      if (idGet && transId) {
        try {
          const data = await verifyBitpayPayment({ trans_id: transId, id_get: idGet });
          if (data.success) {
            setResult(data);
            clearCart();
          } else {
            setErrorMsg(data.message || 'پرداخت توسط درگاه بانکی تایید نگردید.');
          }
        } catch (err) {
          setErrorMsg(err.response?.data?.message || 'خطا در تایید تراکنش درگاه شاپرک.');
        } finally {
          setLoading(false);
        }
        return;
      }

      setErrorMsg('اطلاعات بازگشتی از درگاه پرداخت ناقص یا نامعتبر است.');
      setLoading(false);
    }

    verify();
  }, [transId, idGet, isTorobpay, transactionId, paymentToken, state, amount]);

  if (loading) {
    return (
      <div className="container py-24 flex flex-col items-center justify-center text-center">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 animate-spin ${
            isTorobpay ? 'bg-emerald-50 text-emerald-600' : 'bg-pink-50 text-[#EA3788]'
          }`}
        >
          <Loader2 className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-black text-gray-800">
          {isTorobpay
            ? 'در حال تایید و نهایی‌سازی خرید اعتباری ترب‌پی (Verify & Settle)...'
            : 'در حال تایید نهایی تراکنش بانکی...'}
        </h2>
        <p className="text-xs text-gray-500 mt-2">
          لطفاً شکیبا باشید و پنجره مرورگر را نبندید.
        </p>
      </div>
    );
  }

  const isSuccess = Boolean(result?.success || result?.successful) && !errorMsg;
  const orderTrackingCode =
    result?.trackingCode || result?.order?.trackingCode || transactionId || '—';

  return (
    <div className="container py-12 max-w-2xl">
      <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-xl text-center relative overflow-hidden">
        {/* Status Icon */}
        <div className="mb-5">
          {isSuccess ? (
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20 animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>
          ) : (
            <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-rose-500/20">
              <XCircle className="w-10 h-10" />
            </div>
          )}
        </div>

        {/* Title */}
        <h1 className="text-2xl font-black text-gray-800 mb-2">
          {isSuccess
            ? isTorobpay
              ? 'خرید اعتباری شما با ترب‌پی با موفقیت نهایی شد!'
              : 'پرداخت شما با موفقیت انجام شد!'
            : 'تراکنش پرداخت ناموفق بود'}
        </h1>
        <p className="text-xs text-gray-500 mb-8">
          {isSuccess
            ? 'سفارش شما در سامانه ثبت و تایید نهایی (Settle) گردید و در حال آماده‌سازی در انبار سلورا بیوتی است.'
            : errorMsg || 'پرداخت در درگاه انجام نشد یا توسط شما لغو گردید.'}
        </p>

        {/* Receipt Box */}
        <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 text-xs space-y-3 mb-8 text-right">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200/60">
            <span className="text-gray-500 flex items-center gap-1.5 font-bold">
              <Receipt className="w-4 h-4 text-[#EA3788]" />
              <span>شماره سفارش (کد پیگیری):</span>
            </span>
            <span className="font-mono font-black text-sm text-gray-800">
              {orderTrackingCode}
            </span>
          </div>

          {(result?.refId || result?.transactionId) && (
            <div className="flex items-center justify-between pb-3 border-b border-gray-200/60">
              <span className="text-gray-500 flex items-center gap-1.5 font-bold">
                <CreditCard className="w-4 h-4 text-beauty-primary" />
                <span>
                  {isTorobpay
                    ? 'شناسه تراکنش ترب‌پی (transactionId):'
                    : 'شماره تراکنش بانکی شاپرک (RefID):'}
                </span>
              </span>
              <span className="font-mono font-black text-sm text-emerald-700">
                {result.refId || result.transactionId}
              </span>
            </div>
          )}

          {isTorobpay && result?.torobpayStatus && (
            <div className="flex items-center justify-between pb-3 border-b border-gray-200/60">
              <span className="text-gray-500 flex items-center gap-1.5 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>وضعیت سفارش در درگاه ترب‌پی:</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 font-mono">
                {result.torobpayStatus === 'ONGOING'
                  ? 'ONGOING (تایید و نهایی‌شده)'
                  : result.torobpayStatus}
              </span>
            </div>
          )}

          {result?.order?.finalAmount && (
            <div className="flex items-center justify-between pb-3 border-b border-gray-200/60">
              <span className="text-gray-500 font-bold">مبلغ کل سفارش:</span>
              <span className="font-black text-sm text-[#EA3788]">
                {formatPrice(result.order.finalAmount)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-bold">درگاه پرداخت:</span>
            <span className="font-bold text-gray-800">
              {result?.order?.paymentMethod ||
                (isTorobpay
                  ? 'درگاه خرید اعتباری ترب‌پی (TorobPay)'
                  : 'درگاه آنلاین بیت‌پی (شاپرک)')}
            </span>
          </div>
        </div>

        {/* Helpful Info Notice */}
        {!isSuccess && (
          <div className="mb-6 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px] text-right">
            💡{' '}
            {isTorobpay
              ? 'چنانچه مبلغ پیش‌پرداخت از حساب شما کسر شده باشد، از طریق سرویس بازگشت وجه خودکار (Revert) درگاه ترب‌پی بلافاصله به حساب شما عودت داده می‌شود.'
              : 'چنانچه مبلغی از حساب شما کسر شده باشد، مطابق قوانین شبکه شاپرک، ظرف ۷۲ ساعت به شکل خودکار توسط بانک بازگردانده خواهد شد.'}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {isSuccess ? (
            <>
              <Link
                to={`/order-tracking?code=${orderTrackingCode}`}
                className="w-full sm:w-auto px-6 py-3.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold text-xs rounded-xl shadow-lg shadow-pink-500/25 flex items-center justify-center gap-2 transition-all"
              >
                <span>مشاهده و رهگیری سفارش</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <Link
                to="/shop"
                className="w-full sm:w-auto px-6 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>ادامه خرید از فروشگاه</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/cart"
                className="w-full sm:w-auto px-6 py-3.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold text-xs rounded-xl shadow-lg shadow-pink-500/25 flex items-center justify-center gap-2 transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                <span>بازگشت به سبد خرید و تلاش مجدد</span>
              </Link>
              <Link
                to="/"
                className="w-full sm:w-auto px-6 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all"
              >
                <span>صفحه اصلی</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
