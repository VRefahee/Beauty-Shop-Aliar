import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, 
  ShoppingBag, 
  Headphones, 
  CreditCard, 
  ShoppingCart, 
  LogOut, 
  Check, 
  AlertCircle, 
  MapPin, 
  Save, 
  Eye, 
  Trash2, 
  ArrowLeft,
  Clock,
  Send,
  Search,
  Loader2,
  Sparkles
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import SEO from '../components/common/SEO';
import { 
  updateProfile, 
  getUserOrders, 
  getUserPayments, 
  submitSupportTicket, 
  getUserTickets,
  inquirePostalCode,
  getSettings
} from '../services/api';
import { formatPrice, toPersianDigits } from '../utils/formatters';

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuthStore();
  const { items: cartItems, removeFromCart, getSubtotal } = useCartStore();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('info'); // 'info' | 'orders' | 'support' | 'payments' | 'cart'
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  const [supportPhone, setSupportPhone] = useState('09914226416');

  useEffect(() => {
    getSettings()
      .then((res) => {
        if (res?.settings?.phone) {
          setSupportPhone(res.settings.phone);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  // 1. Profile Info State
  const [infoForm, setInfoForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    province: user?.province || '',
    address: user?.address || '',
    city: user?.city || '',
    postalCode: user?.postalCode || '',
    password: '',
  });
  const [savingInfo, setSavingInfo] = useState(false);
  const [inquiringPostal, setInquiringPostal] = useState(false);

  const handlePostalInquiry = async () => {
    const rawCode = (infoForm.postalCode || '').trim();
    const cleanCode = rawCode.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    if (cleanCode.length !== 10) {
      setFeedback({ message: 'لطفاً یک کد پستی ۱۰ رقمی معتبر وارد نمایید.', type: 'error' });
      return;
    }

    setInquiringPostal(true);
    try {
      const res = await inquirePostalCode(cleanCode);
      if (res.success && res.data) {
        setInfoForm((prev) => ({
          ...prev,
          province: res.data.province || prev.province,
          city: res.data.city || prev.city,
          address: res.data.address || prev.address,
        }));
        setFeedback({
          message: res.isSandbox
            ? `استعلام آدرس از شبیه‌ساز انجام شد: استان ${res.data.province}، شهر ${res.data.city}`
            : `آدرس از سامانه api.ir با موفقیت استعلام شد: استان ${res.data.province}، شهر ${res.data.city}`,
          type: 'success',
        });
      }
    } catch (err) {
      setFeedback({
        message: err.response?.data?.message || 'خطا در استعلام کد پستی.',
        type: 'error',
      });
    } finally {
      setInquiringPostal(false);
    }
  };

  // 2. Orders State
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // 3. Payments State
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  // 4. Support State
  const [tickets, setTickets] = useState([]);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [sendingTicket, setSendingTicket] = useState(false);

  useEffect(() => {
    if (activeTab === 'orders') {
      loadOrders();
    } else if (activeTab === 'payments') {
      loadPayments();
    } else if (activeTab === 'support') {
      loadTickets();
    }
  }, [activeTab]);

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await getUserOrders();
      setOrders(res.orders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingOrders(false);
    }
  };

  const loadPayments = async () => {
    setLoadingPayments(true);
    try {
      const res = await getUserPayments();
      setPayments(res.payments || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPayments(false);
    }
  };

  const loadTickets = async () => {
    try {
      const res = await getUserTickets();
      setTickets(res.tickets || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateInfo = async (e) => {
    e.preventDefault();
    setSavingInfo(true);
    try {
      const payload = { ...infoForm };
      if (!payload.password) delete payload.password;
      if (!payload.email || !payload.email.trim()) delete payload.email;
      const res = await updateProfile(payload);
      if (res.success) {
        updateUser(res.user);
        setFeedback({ message: 'اطلاعات حساب با موفقیت به‌روزرسانی شد.', type: 'success' });
        setTimeout(() => setFeedback({ message: '', type: '' }), 3500);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'خطا در ویرایش اطلاعات.');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleSendTicket = async (e) => {
    e.preventDefault();
    if (!ticketMessage.trim()) return;
    setSendingTicket(true);
    try {
      await submitSupportTicket({
        subject: ticketSubject || 'درخواست پشتیبانی',
        message: ticketMessage,
      });
      setTicketSubject('');
      setTicketMessage('');
      setFeedback({ message: 'پیام شما به پشتیبانی با موفقیت ارسال شد.', type: 'success' });
      loadTickets();
      setTimeout(() => setFeedback({ message: '', type: '' }), 3500);
    } catch (err) {
      alert('خطا در ارسال پیام پشتیبانی.');
    } finally {
      setSendingTicket(false);
    }
  };

  const handleLogout = () => {
    navigate('/', { replace: true });
    setTimeout(() => {
      logout();
    }, 50);
  };

  const menuItems = [
    { id: 'info', label: 'اطلاعات حساب کاربری', icon: User },
    { id: 'orders', label: 'سفارشات من', icon: ShoppingBag, count: orders.length },
    { id: 'support', label: 'پشتیبانی', icon: Headphones },
    { id: 'payments', label: 'تاریخچه پرداخت', icon: CreditCard },
    { id: 'cart', label: 'سبد خرید من', icon: ShoppingCart, count: cartItems.length },
  ];

  return (
    <div className="container py-8 max-w-6xl">
      <SEO title="حساب کاربری من" noIndex={true} />
      {/* Page Title & Breadcrumb */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-800">حساب کاربری من</h1>
          <p className="text-xs text-gray-500 mt-1">خوش آمدید، {user?.name}</p>
        </div>
        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className="px-4 py-2 bg-gradient-to-r from-[#EA3788] to-purple-600 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 hover:opacity-95 transition-opacity"
          >
            <span>ورود به پنل مدیریت سایت</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Global Feedback Toast */}
      {feedback.message && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-2xl flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Dashboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* RIGHT SIDEBAR (MENU) */}
        <div className="md:col-span-4 lg:col-span-3 bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-2">
          
          {/* User Profile Header Badge */}
          <div className="p-3 bg-gray-50 rounded-2xl flex items-center gap-3 mb-3 border border-gray-100">
            <div className="w-12 h-12 rounded-full bg-pink-100 text-[#EA3788] flex items-center justify-center font-black text-base shrink-0">
              {user?.name ? user.name[0] : 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-gray-800 truncate">{user?.name}</div>
              <div className="text-[11px] text-gray-400 font-mono truncate">{user?.phone}</div>
            </div>
          </div>

          {/* Navigation Links */}
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                data-tab={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-[#EA3788] text-white shadow-md shadow-pink-500/20'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.count > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                    isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج از حساب</span>
            </button>
          </div>
        </div>

        {/* LEFT CONTENT VIEW */}
        <div className="md:col-span-8 lg:col-span-9 bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm min-h-[450px]">
          
          {/* TAB 1: PROFILE INFO */}
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-black text-gray-800">اطلاعات حساب کاربری</h2>
                <p className="text-xs text-gray-400 mt-0.5">مشاهده و به‌روزرسانی مشخصات فردی و آدرس ارسال سفارشات</p>
              </div>

              <form onSubmit={handleUpdateInfo} className="space-y-4 text-xs font-medium">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-bold mb-1.5">نام و نام خانوادگی *</label>
                    <input
                      type="text"
                      value={infoForm.name}
                      onChange={(e) => setInfoForm({ ...infoForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-bold mb-1.5">شماره همراه (غیرقابل تغییر)</label>
                    <input
                      type="text"
                      value={infoForm.phone}
                      disabled
                      className="w-full px-3.5 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-gray-400 font-mono text-left dir-ltr cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-bold mb-1.5">ایمیل</label>
                    <input
                      type="email"
                      value={infoForm.email}
                      onChange={(e) => setInfoForm({ ...infoForm, email: e.target.value })}
                      placeholder="info@example.com"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-bold mb-1.5">تغییر کلمه عبور (اختیاری)</label>
                    <input
                      type="password"
                      value={infoForm.password}
                      onChange={(e) => setInfoForm({ ...infoForm, password: e.target.value })}
                      placeholder="در صورت عدم تغییر خالی بگذارید"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-gray-700 font-bold mb-1.5">استان</label>
                    <input
                      type="text"
                      value={infoForm.province}
                      onChange={(e) => setInfoForm({ ...infoForm, province: e.target.value })}
                      placeholder="تهران"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-bold mb-1.5">شهر</label>
                    <input
                      type="text"
                      value={infoForm.city}
                      onChange={(e) => setInfoForm({ ...infoForm, city: e.target.value })}
                      placeholder="تهران"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-gray-700 font-bold">کد پستی</label>
                      <button
                        type="button"
                        onClick={handlePostalInquiry}
                        disabled={inquiringPostal}
                        className="text-[11px] text-[#EA3788] hover:text-beauty-primary-dark font-bold flex items-center gap-1 transition-colors disabled:opacity-50"
                      >
                        {inquiringPostal ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>در حال استعلام...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3 h-3 text-[#EA3788]" />
                            <span>استعلام خودکار آدرس (api.ir)</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        value={infoForm.postalCode}
                        onChange={(e) => setInfoForm({ ...infoForm, postalCode: e.target.value })}
                        placeholder="کد پستی ۱۰ رقمی"
                        dir="ltr"
                        className="flex-1 min-w-0 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 focus:outline-none focus:border-[#EA3788] focus:bg-white text-left placeholder:text-right font-mono"
                      />
                      <button
                        type="button"
                        onClick={handlePostalInquiry}
                        disabled={inquiringPostal}
                        className="shrink-0 px-3.5 py-2.5 bg-[#EA3788] hover:bg-beauty-primary-dark text-white text-[11px] font-bold rounded-xl transition-colors flex items-center gap-1 shadow-2xs disabled:opacity-50"
                      >
                        {inquiringPostal ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Search className="w-3.5 h-3.5" />
                        )}
                        <span>استعلام</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#EA3788]" />
                    <span>آدرس کامل پستی جهت ارسال سفارشات</span>
                  </label>
                  <textarea
                    rows="3"
                    value={infoForm.address}
                    onChange={(e) => setInfoForm({ ...infoForm, address: e.target.value })}
                    placeholder="خیابان اصلی، کوچه، پلاک، زنگ..."
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                  ></textarea>
                </div>

                <div className="pt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingInfo}
                    className="px-6 py-3 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold rounded-xl shadow-md shadow-pink-500/20 flex items-center gap-2 transition-all disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingInfo ? 'در حال ذخیره...' : 'ذخیره تغییرات'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: MY ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-black text-gray-800">سفارشات من</h2>
                <p className="text-xs text-gray-400 mt-0.5">لیست سفارشات خریداری شده و پیگیری وضعیت آنها</p>
              </div>

              {loadingOrders ? (
                <div className="text-center py-12 text-gray-400 text-xs">در حال بارگذاری سفارشات...</div>
              ) : orders.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto" />
                  <div className="text-xs font-bold text-gray-500">هنوز سفارشی ثبت نکرده‌اید.</div>
                  <Link to="/shop" className="inline-block text-xs font-bold text-[#EA3788] hover:underline">
                    مشاهده فروشگاه و خرید
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order._id} className="p-4 sm:p-5 rounded-2xl border border-gray-100 bg-gray-50/50 space-y-3">
                      
                      {/* Order Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 text-xs">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-[#EA3788]">{order.trackingCode}</span>
                          <span className="text-gray-400">|</span>
                          <span className="text-gray-500">
                            {new Date(order.createdAt).toLocaleDateString('fa-IR')}
                          </span>
                        </div>
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-pink-50 text-[#EA3788]">
                          {order.status === 'processing' ? 'در حال پردازش' : order.status}
                        </span>
                      </div>

                      {/* Items Preview */}
                      <div className="flex flex-wrap items-center gap-3 py-1">
                        {order.items?.map((it, idx) => (
                          <div key={idx} className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-gray-100 text-xs">
                            <img src={it.image || '/demo-assets/p-1.png'} alt={it.nameFa} className="w-8 h-8 object-contain rounded-lg" />
                            <span className="font-bold text-gray-700 truncate max-w-[140px]">{it.nameFa}</span>
                            <span className="text-gray-400 font-mono text-[10px]">×{it.quantity}</span>
                          </div>
                        ))}
                      </div>

                      {/* Footer Summary */}
                      <div className="flex justify-between items-center pt-2 text-xs font-bold">
                        <div className="text-gray-500">
                          مبلغ کل: <span className="font-mono font-black text-gray-900 text-sm">{formatPrice(order.finalAmount)}</span>
                        </div>
                        <Link
                          to="/order-tracking"
                          className="text-[#EA3788] hover:underline flex items-center gap-1 font-bold"
                        >
                          <span>پیگیری مرسوله</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </Link>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SUPPORT */}
          {activeTab === 'support' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-black text-gray-800">پشتیبانی و تیکت‌ها</h2>
                <p className="text-xs text-gray-400 mt-0.5">در صورت بروز هرگونه سوال یا مشکل با کارشناسان ما در تماس باشید</p>
              </div>

              {/* Quick Contact Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a href={`tel:${supportPhone.replace(/\s+/g, '')}`} className="p-3.5 bg-pink-50/60 rounded-2xl border border-pink-100 flex items-center gap-3 hover:bg-pink-50 transition-colors">
                  <div className="w-9 h-9 rounded-xl bg-[#EA3788] text-white flex items-center justify-center">
                    <Headphones className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-gray-500">پشتیبانی تلفنی</div>
                    <div className="text-xs font-bold text-gray-800">{toPersianDigits(supportPhone)}</div>
                  </div>
                </a>

                <div className="p-3.5 bg-pink-50/60 rounded-2xl border border-pink-100 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FF6B8B] text-white flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-gray-500">ساعت پاسخگویی</div>
                    <div className="text-xs font-bold text-gray-800">شنبه تا پنجشنبه ۹ الی ۲۱</div>
                  </div>
                </div>
              </div>

              {/* Send Ticket Form */}
              <form onSubmit={handleSendTicket} className="space-y-3 pt-2 text-xs font-medium">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">موضوع پیام</label>
                  <input
                    type="text"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="مثلاً سوال در مورد نحوه ارسال یا بازگشت کالا"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">متن پیام *</label>
                  <textarea
                    rows="3"
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="متن پیام یا سوال خود را اینجا بنویسید..."
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                    required
                  ></textarea>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={sendingTicket}
                    className="px-5 py-2.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold rounded-xl shadow-md shadow-pink-500/20 flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sendingTicket ? 'در حال ارسال...' : 'ارسال پیام به پشتیبانی'}</span>
                  </button>
                </div>
              </form>

              {/* Previous Tickets List */}
              {tickets.length > 0 && (
                <div className="pt-4 border-t border-gray-100 space-y-3">
                  <h3 className="text-xs font-black text-gray-700">پیام‌های قبلی شما:</h3>
                  <div className="space-y-2.5">
                    {tickets.map((t) => (
                      <div key={t._id} className="p-3.5 bg-gray-50 rounded-2xl border border-gray-100 text-xs space-y-1.5">
                        <div className="flex justify-between items-center font-bold">
                          <span className="text-gray-800">{t.subject}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-700">
                            {t.status === 'pending' ? 'در انتظار بررسی' : 'پاسخ داده شده'}
                          </span>
                        </div>
                        <p className="text-gray-600 leading-relaxed">{t.message}</p>
                        {t.reply && (
                          <div className="mt-2 p-2.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100">
                            <b>پاسخ پشتیبان:</b> {t.reply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PAYMENT HISTORY */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-black text-gray-800">تاریخچه پرداخت‌ها</h2>
                <p className="text-xs text-gray-400 mt-0.5">سوابق تراکنش‌های آنلاین و فاکتورهای تسویه شده</p>
              </div>

              {loadingPayments ? (
                <div className="text-center py-12 text-gray-400 text-xs">در حال بارگذاری تراکنش‌ها...</div>
              ) : payments.length === 0 ? (
                <div className="text-center py-12 text-gray-400 text-xs">هیچ تراکنش مالی ثبت نشده است.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                      <tr>
                        <th className="py-3 px-4">کد رهگیری</th>
                        <th className="py-3 px-4">مبلغ پرداخت</th>
                        <th className="py-3 px-4">درگاه / روش</th>
                        <th className="py-3 px-4">تاریخ</th>
                        <th className="py-3 px-4">وضعیت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium">
                      {payments.map((pay) => (
                        <tr key={pay._id} className="hover:bg-gray-50/50">
                          <td className="py-3 px-4 font-mono font-bold text-[#EA3788]">{pay.trackingCode}</td>
                          <td className="py-3 px-4 font-mono font-bold">{formatPrice(pay.amount)}</td>
                          <td className="py-3 px-4 text-gray-600">{pay.paymentMethod || 'پرداخت آنلاین زرین‌پال'}</td>
                          <td className="py-3 px-4 text-gray-500">{new Date(pay.date).toLocaleDateString('fa-IR')}</td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600">
                              موفق
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: CART OVERVIEW */}
          {activeTab === 'cart' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-base font-black text-gray-800">سبد خرید فعلی من</h2>
                  <p className="text-xs text-gray-400 mt-0.5">مشاهده و نهایی‌سازی اقلام انتخابی شما</p>
                </div>
                {cartItems.length > 0 && (
                  <Link
                    to="/cart"
                    className="px-4 py-2 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold text-xs rounded-xl shadow-md transition-all"
                  >
                    تکمیل و پرداخت
                  </Link>
                )}
              </div>

              {cartItems.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto" />
                  <div className="text-xs font-bold text-gray-500">سبد خرید شما در حال حاضر خالی است.</div>
                  <Link to="/shop" className="inline-block text-xs font-bold text-[#EA3788] hover:underline">
                    شروع خرید از فروشگاه
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 border border-gray-100 rounded-2xl overflow-hidden">
                  {cartItems.map((cartItem) => {
                    const p = cartItem.product || {};
                    const pPrice = p.salePrice || p.price || 0;
                    return (
                      <div key={p._id || Math.random()} className="p-4 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.images?.[0] || p.image || '/demo-assets/p-1.png'}
                            alt={p.nameFa}
                            className="w-12 h-12 object-contain rounded-xl border border-gray-100 bg-white"
                          />
                          <div>
                            <div className="font-bold text-gray-800">{p.nameFa}</div>
                            <div className="text-[11px] text-gray-400 mt-0.5">تعداد: {cartItem.quantity} عدد</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="font-mono font-bold text-gray-800">
                            {formatPrice(pPrice * cartItem.quantity)}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(p._id)}
                            className="text-gray-400 hover:text-rose-500 p-1 transition-colors"
                            title="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  <div className="p-4 bg-gray-50 flex justify-between items-center font-bold text-xs">
                    <span>مبلغ قابل پرداخت:</span>
                    <span className="font-mono font-black text-sm text-[#EA3788]">{formatPrice(getSubtotal())}</span>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
