import React, { useState, useEffect } from 'react';
import {
  Eye,
  X,
  Check,
  RefreshCw,
  ShieldCheck,
  RotateCcw,
  Ban,
  Edit3,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  adminGetOrders,
  adminUpdateOrderStatus,
  getTorobpayStatus,
  verifyTorobpayPayment,
  settleTorobpayPayment,
  revertTorobpayPayment,
  cancelTorobpayPayment,
  updateTorobpayOrder,
} from '../../services/api';
import { formatPrice } from '../../utils/formatters';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [feedback, setFeedback] = useState({ message: '', type: '' });

  // TorobPay CPG Admin Action States
  const [tpLoadingAction, setTpLoadingAction] = useState('');
  const [tpLiveStatus, setTpLiveStatus] = useState(null);
  const [tpActionFeedback, setTpActionFeedback] = useState({ message: '', type: '' });
  const [showTpUpdateForm, setShowTpUpdateForm] = useState(false);
  const [tpUpdateAmountToman, setTpUpdateAmountToman] = useState('');
  const [tpUpdateItems, setTpUpdateItems] = useState([]);

  const statusOptions = [
    {
      value: 'pending',
      label: 'در انتظار پرداخت',
      color: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    },
    {
      value: 'processing',
      label: 'در حال پردازش در انبار',
      color: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      value: 'packed',
      label: 'بسته‌بندی شده',
      color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      value: 'shipped',
      label: 'تحویل داده شده به پست',
      color: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    {
      value: 'delivered',
      label: 'تحویل داده شده به مشتری',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      value: 'cancelled',
      label: 'لغو شده',
      color: 'bg-rose-50 text-rose-700 border-rose-200',
    },
  ];

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await adminGetOrders(statusFilter);
      const list = res.orders || [];
      setOrders(list);
      if (selectedOrder) {
        const refreshed = list.find((o) => o._id === selectedOrder._id);
        if (refreshed) setSelectedOrder(refreshed);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const handleOpenOrderModal = (order) => {
    setSelectedOrder(order);
    setTpLiveStatus(null);
    setTpActionFeedback({ message: '', type: '' });
    setShowTpUpdateForm(false);
    setTpUpdateItems(order.items ? order.items.map((it) => ({ ...it })) : []);
    setTpUpdateAmountToman(order.finalAmount ? String(order.finalAmount) : '');
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await adminUpdateOrderStatus(orderId, newStatus);
      setFeedback({ message: 'وضعیت سفارش با موفقیت به‌روزرسانی شد.', type: 'success' });
      fetchOrders();
      setTimeout(() => setFeedback({ message: '', type: '' }), 3000);
    } catch (err) {
      alert('خطا در تغییر وضعیت سفارش.');
    }
  };

  // --- TOROBPAY LIFECYCLE HANDLERS ---
  const handleTorobpayInquireStatus = async () => {
    if (!selectedOrder) return;
    setTpLoadingAction('status');
    setTpActionFeedback({ message: '', type: '' });
    try {
      const res = await getTorobpayStatus({
        orderId: selectedOrder._id,
        paymentToken: selectedOrder.paymentToken,
        transactionId: selectedOrder.transactionId || selectedOrder.trackingCode,
      });
      setTpLiveStatus(res);
      if (res.order) setSelectedOrder(res.order);
      setTpActionFeedback({
        message: `وضعیت زنده از ترب‌پی استعلام شد: ${res.response?.status} (${res.statusInfo?.labelFa || ''})`,
        type: 'success',
      });
      fetchOrders();
    } catch (err) {
      setTpActionFeedback({
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.user_message ||
          'خطا در استعلام وضعیت از ترب‌پی.',
        type: 'error',
      });
    } finally {
      setTpLoadingAction('');
    }
  };

  const handleTorobpayVerify = async () => {
    if (!selectedOrder) return;
    setTpLoadingAction('verify');
    setTpActionFeedback({ message: '', type: '' });
    try {
      const res = await verifyTorobpayPayment({
        orderId: selectedOrder._id,
        paymentToken: selectedOrder.paymentToken,
        transactionId: selectedOrder.transactionId || selectedOrder.trackingCode,
        autoSettle: false,
      });
      if (res.order) setSelectedOrder(res.order);
      setTpActionFeedback({
        message: res.message || 'تراکنش با موفقیت در ترب‌پی Verify شد.',
        type: 'success',
      });
      fetchOrders();
    } catch (err) {
      setTpActionFeedback({
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.user_message ||
          'خطا در تایید (Verify) سفارش در ترب‌پی.',
        type: 'error',
      });
    } finally {
      setTpLoadingAction('');
    }
  };

  const handleTorobpaySettle = async () => {
    if (!selectedOrder) return;
    setTpLoadingAction('settle');
    setTpActionFeedback({ message: '', type: '' });
    try {
      const res = await settleTorobpayPayment({
        orderId: selectedOrder._id,
        paymentToken: selectedOrder.paymentToken,
        transactionId: selectedOrder.transactionId || selectedOrder.trackingCode,
      });
      if (res.order) setSelectedOrder(res.order);
      setTpActionFeedback({
        message: res.message || 'سفارش در ترب‌پی با موفقیت نهایی (Settle -> ONGOING) شد.',
        type: 'success',
      });
      fetchOrders();
    } catch (err) {
      setTpActionFeedback({
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.user_message ||
          'خطا در نهایی‌سازی (Settle) سفارش در ترب‌پی.',
        type: 'error',
      });
    } finally {
      setTpLoadingAction('');
    }
  };

  const handleTorobpayRevert = async () => {
    if (!selectedOrder) return;
    if (
      !window.confirm(
        'آیا از بازگشت آنی وجه (Revert - مخصوص سفارش‌های زیر ۳۰ دقیقه پیش از تایید نهایی) اطمینان دارید؟'
      )
    ) {
      return;
    }
    setTpLoadingAction('revert');
    setTpActionFeedback({ message: '', type: '' });
    try {
      const res = await revertTorobpayPayment({
        orderId: selectedOrder._id,
        paymentToken: selectedOrder.paymentToken,
        transactionId: selectedOrder.transactionId || selectedOrder.trackingCode,
      });
      if (res.order) setSelectedOrder(res.order);
      setTpActionFeedback({
        message: res.message || 'سفارش با موفقیت Revert شد و وجه به کاربر عودت گردید.',
        type: 'success',
      });
      fetchOrders();
    } catch (err) {
      setTpActionFeedback({
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.user_message ||
          'خطا در عملیات Revert ترب‌پی.',
        type: 'error',
      });
    } finally {
      setTpLoadingAction('');
    }
  };

  const handleTorobpayCancel = async () => {
    if (!selectedOrder) return;
    if (
      !window.confirm(
        'آیا از لغو کامل سفارش در ترب‌پی (Cancel) و عودت وجه به مشتری (شاپرک یا پایا) اطمینان دارید؟'
      )
    ) {
      return;
    }
    setTpLoadingAction('cancel');
    setTpActionFeedback({ message: '', type: '' });
    try {
      const res = await cancelTorobpayPayment({
        orderId: selectedOrder._id,
        paymentToken: selectedOrder.paymentToken,
        transactionId: selectedOrder.transactionId || selectedOrder.trackingCode,
      });
      if (res.order) setSelectedOrder(res.order);
      setTpActionFeedback({
        message: res.message || 'سفارش با موفقیت در ترب‌پی لغو (CANCELED) شد.',
        type: 'success',
      });
      fetchOrders();
    } catch (err) {
      setTpActionFeedback({
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.user_message ||
          'خطا در لغو سفارش ترب‌پی.',
        type: 'error',
      });
    } finally {
      setTpLoadingAction('');
    }
  };

  const handleTorobpayUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    const newAmount = Number(tpUpdateAmountToman);
    if (!newAmount || newAmount >= Number(selectedOrder.finalAmount)) {
      setTpActionFeedback({
        message: `طبق قوانین ترب‌پی، مبلغ جدید سفارش (${newAmount.toLocaleString('fa-IR')} تومان) باید حتماً کمتر از مبلغ قبلی (${Number(selectedOrder.finalAmount).toLocaleString('fa-IR')} تومان) باشد.`,
        type: 'error',
      });
      return;
    }

    setTpLoadingAction('update');
    setTpActionFeedback({ message: '', type: '' });
    try {
      const res = await updateTorobpayOrder({
        orderId: selectedOrder._id,
        paymentToken: selectedOrder.paymentToken,
        transactionId: selectedOrder.transactionId || selectedOrder.trackingCode,
        items: tpUpdateItems,
        finalAmount: newAmount,
        shippingFee: selectedOrder.shippingFee || 0,
      });
      if (res.order) setSelectedOrder(res.order);
      setShowTpUpdateForm(false);
      setTpActionFeedback({
        message:
          res.message ||
          'سفارش فعال در ترب‌پی با موفقیت به‌روزرسانی شد و مابه‌التفاوت اقساط محاسبه گردید.',
        type: 'success',
      });
      fetchOrders();
    } catch (err) {
      setTpActionFeedback({
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.user_message ||
          'خطا در به‌روزرسانی سفارش فعال ترب‌پی.',
        type: 'error',
      });
    } finally {
      setTpLoadingAction('');
    }
  };

  const getStatusBadge = (val) => {
    const opt = statusOptions.find((o) => o.value === val);
    return opt || { label: val, color: 'bg-gray-50 text-gray-700 border-gray-200' };
  };

  const getTorobpayBadge = (tpStatus) => {
    if (!tpStatus) return { label: 'NEW', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    if (['ONGOING', 'SETTLE', 'PAID'].includes(tpStatus)) {
      return { label: tpStatus, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
    if (tpStatus === 'UPDATED') {
      return { label: 'UPDATED', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    }
    if (['W_FOR_SETTLE', 'VERIFY'].includes(tpStatus)) {
      return { label: tpStatus, color: 'bg-blue-50 text-blue-700 border-blue-200' };
    }
    if (['FAILED', 'CANCELED', 'REVERT'].includes(tpStatus)) {
      return { label: tpStatus, color: 'bg-rose-50 text-rose-700 border-rose-200' };
    }
    return { label: tpStatus, color: 'bg-amber-50 text-amber-700 border-amber-200' };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800">مدیریت سفارشات</h1>
          <p className="text-xs text-gray-500 mt-1">
            مشاهده لیست سفارشات، تغییر وضعیت ارسال و مدیریت چرخه حیات تراکنش‌های اعتباری ترب‌پی (CPG)
          </p>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-gray-200 shadow-sm text-xs font-bold">
          <span className="text-gray-400">فیلتر وضعیت:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent focus:outline-none text-gray-700 cursor-pointer"
          >
            <option value="all">همه سفارشات</option>
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback.message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-2xl flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-gray-400 text-xs">
            در حال بارگذاری سفارشات...
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-xs">
            سفارشی با این وضعیت یافت نشد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                <tr>
                  <th className="py-3.5 px-4">کد سفارش</th>
                  <th className="py-3.5 px-4">مشتری</th>
                  <th className="py-3.5 px-4">درگاه پرداخت</th>
                  <th className="py-3.5 px-4">مبلغ کل</th>
                  <th className="py-3.5 px-4">تاریخ ثبت</th>
                  <th className="py-3.5 px-4">وضعیت سفارش</th>
                  <th className="py-3.5 px-4 text-center">جزئیات و عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {orders.map((o) => {
                  const badge = getStatusBadge(o.status);
                  const isTp = o.paymentGateway === 'torobpay' || Boolean(o.paymentToken);
                  const tpBadge = isTp ? getTorobpayBadge(o.torobpayStatus) : null;

                  return (
                    <tr key={o._id} className="hover:bg-gray-50/50">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#EA3788]">
                        {o.trackingCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-800">{o.customer?.name}</div>
                        <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                          {o.customer?.phone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {isTp ? (
                          <div className="flex flex-col items-start gap-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                              <span>ترب‌پی (اقساطی)</span>
                            </span>
                            {tpBadge && (
                              <span
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold ${tpBadge.color}`}
                              >
                                {tpBadge.label}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                            بیت‌پی (شاپرک)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-gray-900">
                        {formatPrice(o.finalAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-gray-500">
                        {new Date(o.createdAt).toLocaleDateString('fa-IR')}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={o.status}
                          onChange={(e) => handleStatusChange(o._id, e.target.value)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer focus:outline-none transition-all ${badge.color}`}
                        >
                          {statusOptions.map((opt) => (
                            <option
                              key={opt.value}
                              value={opt.value}
                              className="bg-white text-gray-800"
                            >
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleOpenOrderModal(o)}
                          className="p-2 text-[#0CC7A1] hover:bg-teal-50 rounded-xl transition-colors font-bold inline-flex items-center gap-1"
                          title="مشاهده فاکتور و عملیات درگاه"
                        >
                          <Eye className="w-4 h-4" />
                          <span>مشاهده</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ORDER DETAILS & TOROBPAY MANAGEMENT MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-black text-gray-800 flex items-center gap-2">
                  <span>جزئیات سفارش</span>
                  <span className="text-[#EA3788] font-mono">
                    {selectedOrder.trackingCode}
                  </span>
                </h2>
                <span className="text-xs text-gray-400">
                  ثبت شده در {new Date(selectedOrder.createdAt).toLocaleString('fa-IR')}
                </span>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Info */}
            <div className="bg-gray-50 rounded-2xl p-4 mb-6 border border-gray-100 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500 font-bold">گیرنده:</span>
                <span className="font-bold text-gray-800">
                  {selectedOrder.customer?.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-bold">شماره تماس:</span>
                <span className="font-mono">{selectedOrder.customer?.phone}</span>
              </div>
              {(selectedOrder.customer?.province || selectedOrder.customer?.city) && (
                <div className="flex justify-between">
                  <span className="text-gray-500 font-bold">استان و شهر:</span>
                  <span className="text-gray-800 font-bold">
                    {selectedOrder.customer?.province || 'تهران'} -{' '}
                    {selectedOrder.customer?.city || 'تهران'}
                  </span>
                </div>
              )}
              {selectedOrder.customer?.postalCode && (
                <div className="flex justify-between">
                  <span className="text-gray-500 font-bold">کد پستی:</span>
                  <span className="font-mono">{selectedOrder.customer?.postalCode}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500 font-bold">آدرس ارسال:</span>
                <span className="text-gray-700 text-right max-w-xs">
                  {selectedOrder.customer?.address}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-bold">روش پرداخت:</span>
                <span className="text-[#0CC7A1] font-bold">
                  {selectedOrder.paymentMethod || 'درگاه آنلاین'}
                </span>
              </div>
            </div>

            {/* TOROBPAY CPG OPERATIONS PANEL */}
            {(selectedOrder.paymentGateway === 'torobpay' ||
              Boolean(selectedOrder.paymentToken)) && (
              <div className="mb-6 p-5 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-teal-50/50 border border-emerald-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-emerald-200/70">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-xs sm:text-sm font-black text-emerald-950">
                      پنل عملیات درگاه خرید اعتباری ترب‌پی (TorobPay CPG)
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                      getTorobpayBadge(selectedOrder.torobpayStatus).color
                    }`}
                  >
                    وضعیت فعلی: {selectedOrder.torobpayStatus || 'NEW'}
                  </span>
                </div>

                {/* Token & Transaction ID Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] bg-white/80 p-3 rounded-xl border border-emerald-100">
                  <div>
                    <span className="text-gray-500 block">شناسه تراکنش (transactionId):</span>
                    <span className="font-mono font-bold text-gray-800 break-all">
                      {selectedOrder.transactionId || selectedOrder.trackingCode}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">توکن پرداخت (paymentToken):</span>
                    <span className="font-mono font-bold text-emerald-700 break-all">
                      {selectedOrder.paymentToken || selectedOrder.authority || '—'}
                    </span>
                  </div>
                </div>

                {/* Live Status Result Box */}
                {tpLiveStatus?.response && (
                  <div className="p-3 bg-white rounded-xl border border-emerald-200 text-xs space-y-1">
                    <div className="font-bold text-emerald-800 flex items-center justify-between">
                      <span>نتیجه استعلام زنده (GET /status):</span>
                      <span className="font-mono bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-md">
                        {tpLiveStatus.response.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-600">
                      نگاشت وضعیت: <strong>{tpLiveStatus.statusInfo?.labelFa}</strong>
                    </div>
                    <div className="text-[11px] text-gray-500 font-mono">
                      مبلغ ثبت‌شده در ترب‌پی:{' '}
                      {Number(tpLiveStatus.response.amount || 0).toLocaleString('fa-IR')} ریال
                    </div>
                  </div>
                )}

                {/* Feedback Message */}
                {tpActionFeedback.message && (
                  <div
                    className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                      tpActionFeedback.type === 'error'
                        ? 'bg-rose-50 border border-rose-200 text-rose-700'
                        : 'bg-emerald-100/80 border border-emerald-300 text-emerald-900'
                    }`}
                  >
                    {tpActionFeedback.type === 'error' ? (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{tpActionFeedback.message}</span>
                  </div>
                )}

                {/* Action Buttons Grid (All TorobPay CPG Endpoints) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {/* 1. Status Inquiry (/status) */}
                  <button
                    type="button"
                    disabled={Boolean(tpLoadingAction)}
                    onClick={handleTorobpayInquireStatus}
                    className="px-3 py-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {tpLoadingAction === 'status' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>استعلام وضعیت (Status)</span>
                  </button>

                  {/* 2. Verify (/verify) */}
                  <button
                    type="button"
                    disabled={Boolean(tpLoadingAction)}
                    onClick={handleTorobpayVerify}
                    className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {tpLoadingAction === 'verify' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>تایید اولیه (Verify)</span>
                  </button>

                  {/* 3. Settle (/settle) */}
                  <button
                    type="button"
                    disabled={Boolean(tpLoadingAction)}
                    onClick={handleTorobpaySettle}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {tpLoadingAction === 'settle' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    <span>نهایی‌سازی (Settle)</span>
                  </button>

                  {/* 4. Update Active Order (/update) */}
                  <button
                    type="button"
                    disabled={Boolean(tpLoadingAction)}
                    onClick={() => setShowTpUpdateForm(!showTpUpdateForm)}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>به‌روزرسانی مبلغ (Update)</span>
                  </button>

                  {/* 5. Revert (/revert - <30 mins) */}
                  <button
                    type="button"
                    disabled={Boolean(tpLoadingAction)}
                    onClick={handleTorobpayRevert}
                    className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {tpLoadingAction === 'revert' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5" />
                    )}
                    <span>بازگشت وجه (Revert)</span>
                  </button>

                  {/* 6. Cancel (/cancel - Shaparak/Paya) */}
                  <button
                    type="button"
                    disabled={Boolean(tpLoadingAction)}
                    onClick={handleTorobpayCancel}
                    className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {tpLoadingAction === 'cancel' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Ban className="w-3.5 h-3.5" />
                    )}
                    <span>لغو کامل (Cancel)</span>
                  </button>
                </div>

                {/* Expandable Update Order Form (POST /api/online/payment/v1/update - Pages 32-35) */}
                {showTpUpdateForm && (
                  <form
                    onSubmit={handleTorobpayUpdateSubmit}
                    className="p-4 bg-white rounded-2xl border border-indigo-200 space-y-3 text-xs"
                  >
                    <div className="font-black text-indigo-900 flex items-center justify-between">
                      <span>ویرایش و کاهش مبلغ سفارش فعال (ONGOING) در ترب‌پی</span>
                      <span className="text-[10px] text-gray-500 font-normal">
                        مبلغ فعلی: {formatPrice(selectedOrder.finalAmount)}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 leading-relaxed">
                      طبق مستندات ترب‌پی، فقط سفارش‌های با وضعیت <strong>ONGOING</strong> و بدون کد
                      تخفیف قابل ویرایش هستند و مبلغ جدید سفارش باید حتماً <strong>کمتر</strong> از
                      مبلغ قبلی باشد تا مابه‌التفاوت اقساط به کاربر بازگردانده شود.
                    </p>

                    {/* Editable Item Quantities */}
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {tpUpdateItems.map((it, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-xl border border-gray-200"
                        >
                          <span className="font-bold text-gray-700 truncate max-w-[200px]">
                            {it.nameFa} ({formatPrice(it.price)})
                          </span>
                          <div className="flex items-center gap-2">
                            <label className="text-[10px] text-gray-500">تعداد:</label>
                            <input
                              type="number"
                              min={1}
                              max={it.quantity}
                              value={it.quantity}
                              onChange={(e) => {
                                const newQty = Math.max(1, Number(e.target.value) || 1);
                                const next = tpUpdateItems.map((row, idx) =>
                                  idx === i ? { ...row, quantity: newQty } : row
                                );
                                setTpUpdateItems(next);
                                const calcTotal =
                                  next.reduce(
                                    (s, r) => s + Number(r.price || 0) * Number(r.quantity || 1),
                                    0
                                  ) + Number(selectedOrder.shippingFee || 0);
                                setTpUpdateAmountToman(String(calcTotal));
                              }}
                              className="w-16 px-2 py-1 bg-white border border-gray-300 rounded-lg text-center font-mono"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="block font-bold text-gray-700 mb-1">
                        مبلغ کل جدید سفارش (تومان - باید کمتر از{' '}
                        {Number(selectedOrder.finalAmount).toLocaleString('fa-IR')} تومان باشد):
                      </label>
                      <input
                        type="number"
                        value={tpUpdateAmountToman}
                        onChange={(e) => setTpUpdateAmountToman(e.target.value)}
                        max={Number(selectedOrder.finalAmount) - 100}
                        min={20000}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl font-mono text-left dir-ltr focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowTpUpdateForm(false)}
                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold"
                      >
                        انصراف
                      </button>
                      <button
                        type="submit"
                        disabled={tpLoadingAction === 'update'}
                        className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1.5"
                      >
                        {tpLoadingAction === 'update' && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        <span>ارسال درخواست Update به ترب‌پی</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Items List */}
            <div className="space-y-3 mb-6">
              <h3 className="text-xs font-black text-gray-700">اقلام خریداری شده:</h3>
              <div className="divide-y divide-gray-100 border border-gray-100 rounded-2xl overflow-hidden">
                {selectedOrder.items?.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image || '/demo-assets/p-1.png'}
                        alt={item.nameFa}
                        className="w-12 h-12 object-contain rounded-xl border border-gray-100 bg-white"
                      />
                      <div>
                        <div className="font-bold text-gray-800">{item.nameFa}</div>
                        <div className="text-[11px] text-gray-400 font-mono">
                          تعداد: {item.quantity} عدد
                        </div>
                      </div>
                    </div>
                    <div className="font-bold text-gray-800">
                      {formatPrice(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Summary */}
            <div className="bg-pink-50/50 p-4 rounded-2xl border border-pink-100 text-xs space-y-2">
              <div className="flex justify-between text-gray-600 font-medium">
                <span>مجموع اقلام:</span>
                <span>{formatPrice(selectedOrder.totalPrice)}</span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-rose-600 font-bold">
                  <span>تخفیف:</span>
                  <span>- {formatPrice(selectedOrder.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600 font-medium">
                <span>هزینه ارسال:</span>
                <span>
                  {selectedOrder.shippingFee
                    ? formatPrice(selectedOrder.shippingFee)
                    : 'رایگان'}
                </span>
              </div>
              <div className="pt-2 border-t border-pink-200 flex justify-between text-sm font-black text-[#EA3788]">
                <span>مبلغ پرداختی نهایی:</span>
                <span>{formatPrice(selectedOrder.finalAmount)}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
