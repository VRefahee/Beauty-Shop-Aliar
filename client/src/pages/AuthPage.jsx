import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  LogIn, 
  UserPlus, 
  ShieldCheck, 
  AlertCircle, 
  ArrowLeft,
  Smartphone,
  KeyRound,
  Check,
  RotateCcw,
  Loader2,
  Lock,
  User,
  ArrowRight
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { loginUser, sendOtp, verifyOtp, verifyOtpCode, registerWithPassword } from '../services/api';
import SEO from '../components/common/SEO';

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState('otp'); // 'otp' | 'login' | 'register'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Helper: Normalize Iranian phone input
  const cleanPhoneInput = (val) => {
    let p = String(val || '')
      .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/\D/g, '')
      .trim();
    if (p.startsWith('0098')) p = p.slice(4);
    else if (p.startsWith('98')) p = p.slice(2);
    if (p.length === 10 && p.startsWith('9')) p = '0' + p;
    return p;
  };

  // Helper: Normalize OTP code input (5 digits max, numbers only)
  const cleanCodeInput = (val) => {
    return String(val || '')
      .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/\D/g, '')
      .slice(0, 5);
  };

  // --- 4-Step Registration State ---
  // 1: Phone input -> 2: OTP input -> 3: Set Password -> 4: Logged In / Complete
  const [regStep, setRegStep] = useState(1);
  const [regPhone, setRegPhone] = useState('');
  const [regName, setRegName] = useState('');
  const [regOtpCode, setRegOtpCode] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [regTimer, setRegTimer] = useState(0);
  const [devRegOtp, setDevRegOtp] = useState('');

  // --- Quick OTP Login State ---
  const [otpLoginStep, setOtpLoginStep] = useState(1);
  const [otpLoginPhone, setOtpLoginPhone] = useState('');
  const [otpLoginCode, setOtpLoginCode] = useState('');
  const [otpLoginTimer, setOtpLoginTimer] = useState(0);
  const [devOtpLoginCode, setDevOtpLoginCode] = useState('');

  // --- Password Login State ---
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  // Timer for Registration OTP
  useEffect(() => {
    let interval = null;
    if (regTimer > 0) {
      interval = setInterval(() => {
        setRegTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [regTimer]);

  // Timer for Quick OTP Login
  useEffect(() => {
    let interval = null;
    if (otpLoginTimer > 0) {
      interval = setInterval(() => {
        setOtpLoginTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [otpLoginTimer]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // =========================================================================
  // 4-STEP REGISTRATION FLOW
  // =========================================================================

  // Step 1: Submit Phone & Send OTP
  const handleRegSendOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSuccessMsg('');
    setDevRegOtp('');

    const cleanPhone = cleanPhoneInput(regPhone);
    if (!cleanPhone || !/^09\d{9}$/.test(cleanPhone)) {
      setError('لطفاً شماره همراه معتبر ۱۱ رقمی وارد نمایید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).');
      return;
    }

    setLoading(true);
    try {
      const res = await sendOtp(cleanPhone);
      if (res.success) {
        setRegStep(2);
        setRegTimer(res.expiresIn || 180);
        setSuccessMsg(res.message || 'کد تایید با موفقیت ارسال شد.');
        if (res.devCode) {
          setDevRegOtp(res.devCode);
          setRegOtpCode(res.devCode);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'خطا در ارسال کد تایید پیامکی.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP Code
  const handleRegVerifyOtpCode = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanPhone = cleanPhoneInput(regPhone);
    const cleanCode = cleanCodeInput(regOtpCode);

    if (!cleanCode || cleanCode.length !== 5) {
      setError('لطفاً کد تایید ۵ رقمی را کامل وارد نمایید.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtpCode({ phone: cleanPhone, code: cleanCode });
      if (res.success) {
        setRegStep(3);
        setSuccessMsg('کد تایید تایید شد. لطفاً کلمه عبور حساب خود را تنظیم فرمایید.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'کد تایید وارد شده نامعتبر است یا منقضی شده است.');
    } finally {
      setLoading(false);
    }
  };

  // Step 3 & 4: Set Password & Complete Registration
  const handleRegSetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!regPassword || regPassword.length < 6) {
      setError('کلمه عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }

    if (regPassword !== regPasswordConfirm) {
      setError('تکرار کلمه عبور با کلمه عبور وارد شده یکسان نیست.');
      return;
    }

    const cleanPhone = cleanPhoneInput(regPhone);
    const cleanCode = cleanCodeInput(regOtpCode);

    setLoading(true);
    try {
      const res = await registerWithPassword({
        phone: cleanPhone,
        code: cleanCode,
        password: regPassword,
        name: regName.trim() || undefined,
      });

      if (res.success) {
        setRegStep(4);
        setSuccessMsg(res.message || 'ثبت‌نام با موفقیت انجام شد!');
        setAuth(res.user, res.token);

        setTimeout(() => {
          if (res.user.role === 'admin') {
            navigate('/admin');
          } else {
            navigate(from === '/login' ? '/profile' : from);
          }
        }, 1200);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'خطا در تکمیل ثبت‌نام و ذخیره کلمه عبور.');
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // STANDARD PASSWORD LOGIN
  // =========================================================================
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('لطفاً شماره همراه/ایمیل و کلمه عبور را وارد کنید.');
      return;
    }

    setLoading(true);
    try {
      const data = await loginUser(identifier.trim(), password);
      if (data.success) {
        setAuth(data.user, data.token);
        if (data.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate(from === '/login' ? '/profile' : from);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'شماره یا کلمه عبور نادرست است.');
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // QUICK OTP LOGIN FLOW
  // =========================================================================
  const handleOtpLoginSend = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSuccessMsg('');
    setDevOtpLoginCode('');

    const cleanPhone = cleanPhoneInput(otpLoginPhone);
    if (!cleanPhone || !/^09\d{9}$/.test(cleanPhone)) {
      setError('لطفاً شماره همراه معتبر ۱۱ رقمی وارد نمایید (مثال: ۰۹۱۲۳۴۵۶۷۸۹).');
      return;
    }

    setLoading(true);
    try {
      const res = await sendOtp(cleanPhone);
      if (res.success) {
        setOtpLoginStep(2);
        setOtpLoginTimer(res.expiresIn || 180);
        setSuccessMsg(res.message || 'کد تایید ارسال شد.');
        if (res.devCode) {
          setDevOtpLoginCode(res.devCode);
          setOtpLoginCode(res.devCode);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'خطا در ارسال کد تایید.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpLoginVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanPhone = cleanPhoneInput(otpLoginPhone);
    const cleanCode = cleanCodeInput(otpLoginCode);

    if (!cleanCode || cleanCode.length !== 5) {
      setError('لطفاً کد تایید ۵ رقمی را کامل وارد نمایید.');
      return;
    }

    setLoading(true);
    try {
      const data = await verifyOtp({ phone: cleanPhone, code: cleanCode });
      if (data.success) {
        setAuth(data.user, data.token);
        if (data.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate(from === '/login' ? '/profile' : from);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'کد تایید نامعتبر است.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-12 flex justify-center items-center min-h-[75vh]">
      <SEO title="ورود و ثبت‌نام" noIndex={true} />
      <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-gray-100 shadow-xl relative overflow-hidden">
        
        {/* Top Decorative Header */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-block mb-3">
            <img src="/demo-assets/logo.png" alt="سلورا بیوتی" className="h-16 w-auto object-contain mx-auto transition-transform hover:scale-105 drop-shadow-xs" />
          </Link>
          <h1 className="text-lg font-black text-gray-800">
            {activeTab === 'otp'
              ? 'ورود سریع با پیامک (OTP)'
              : activeTab === 'login'
              ? 'ورود با کلمه عبور'
              : 'ثبت‌نام جدید با پیامک'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {activeTab === 'otp'
              ? 'ارسال کد یک‌بار مصرف به شماره همراه'
              : activeTab === 'login'
              ? 'ورود با شماره همراه یا ایمیل و کلمه عبور'
              : 'احراز هویت پیامکی و تنظیم حساب کاربری'}
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-gray-50 p-1.5 rounded-2xl mb-5 border border-gray-100 text-xs font-bold">
          <button
            type="button"
            onClick={() => { setActiveTab('otp'); setError(''); setSuccessMsg(''); }}
            className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'otp'
                ? 'bg-white text-[#EA3788] shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>ورود پیامکی (OTP)</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('login'); setError(''); setSuccessMsg(''); }}
            className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'login'
                ? 'bg-white text-[#EA3788] shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>ورود با رمز</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('register'); setError(''); setSuccessMsg(''); }}
            className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'register'
                ? 'bg-white text-[#EA3788] shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>ثبت‌نام کامل</span>
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-600 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-700 text-xs font-semibold">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 1. 4-STEP REGISTRATION TAB */}
        {activeTab === 'register' && (
          <div>
            {/* 4-Step Progress Indicator */}
            <div className="mb-6">
              <div className="flex items-center justify-between text-[11px] font-bold text-gray-500 mb-2">
                <div className={`flex items-center gap-1 ${regStep >= 1 ? 'text-[#EA3788]' : ''}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${regStep >= 1 ? 'bg-[#EA3788] text-white' : 'bg-gray-200'}`}>1</span>
                  <span>شماره همراه</span>
                </div>
                <div className={`flex items-center gap-1 ${regStep >= 2 ? 'text-[#EA3788]' : ''}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${regStep >= 2 ? 'bg-[#EA3788] text-white' : 'bg-gray-200'}`}>2</span>
                  <span>کد تایید</span>
                </div>
                <div className={`flex items-center gap-1 ${regStep >= 3 ? 'text-[#EA3788]' : ''}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${regStep >= 3 ? 'bg-[#EA3788] text-white' : 'bg-gray-200'}`}>3</span>
                  <span>تنظیم پسورد</span>
                </div>
                <div className={`flex items-center gap-1 ${regStep >= 4 ? 'text-emerald-600' : ''}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${regStep >= 4 ? 'bg-emerald-500 text-white' : 'bg-gray-200'}`}>4</span>
                  <span>ورود</span>
                </div>
              </div>
              <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-[#EA3788] to-[#FF6B8B] h-full transition-all duration-300"
                  style={{ width: `${(regStep / 4) * 100}%` }}
                />
              </div>
            </div>

            {/* Dev OTP Helper */}
            {devRegOtp && (
              <div className="mb-4 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center justify-between">
                <span>کد آزمایشی ارسالی: <b className="font-mono text-sm">{devRegOtp}</b></span>
                <span className="text-[10px] bg-amber-200/60 px-2 py-0.5 rounded-md font-bold">شبیه‌ساز api.ir</span>
              </div>
            )}

            {/* STEP 1: Phone & Name Input */}
            {regStep === 1 && (
              <form onSubmit={handleRegSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    شماره تلفن همراه *
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(cleanPhoneInput(e.target.value))}
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    maxLength={11}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#EA3788] focus:bg-white transition-all text-left dir-ltr font-mono"
                    required
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    کد پیامکی فعال‌سازی به این شماره ارسال خواهد شد.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    نام و نام خانوادگی (جهت ثبت در فاکتور)
                  </label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="مثلاً شیوا محمدی"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#EA3788] focus:bg-white transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold rounded-xl text-xs shadow-lg shadow-pink-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>مرحله بعد: دریافت کد تایید پیامکی</span>
                      <ArrowLeft className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* STEP 2: OTP Code Verification */}
            {regStep === 2 && (
              <form onSubmit={handleRegVerifyOtpCode} className="space-y-4">
                <div className="p-3 bg-gray-50 rounded-2xl flex items-center justify-between text-xs border border-gray-100">
                  <div>
                    <span className="text-gray-500">کد ارسال شده به: </span>
                    <span className="font-mono font-bold text-gray-800">{regPhone}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRegStep(1)}
                    className="text-[#EA3788] hover:underline font-bold text-[11px]"
                  >
                    ویرایش شماره
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 text-center">
                    کد تایید ۵ رقمی پیامک‌شده را وارد کنید:
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    value={regOtpCode}
                    onChange={(e) => setRegOtpCode(cleanCodeInput(e.target.value))}
                    placeholder="— — — — —"
                    autoFocus
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-[#EA3788]/40 focus:border-[#EA3788] rounded-xl text-lg tracking-widest font-mono text-center focus:outline-none focus:bg-white transition-all"
                    required
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                  {regTimer > 0 ? (
                    <span className="font-mono text-gray-600">
                      {formatTimer(regTimer)} تا امکان ارسال مجدد
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRegSendOtp}
                      disabled={loading}
                      className="text-[#EA3788] hover:underline font-bold flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>ارسال مجدد کد تایید</span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold rounded-xl text-xs shadow-lg shadow-pink-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>تایید کد و مرحله بعد</span>
                      <ArrowLeft className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* STEP 3: Set Password */}
            {regStep === 3 && (
              <form onSubmit={handleRegSetPassword} className="space-y-4">
                <div className="p-3 bg-emerald-50 rounded-2xl flex items-center gap-2 text-xs border border-emerald-200 text-emerald-800">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>شماره {regPhone} تایید شد. لطفاً برای حساب خود رمز عبور تعیین فرمایید:</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    کلمه عبور جدید (حداقل ۶ کاراکتر) *
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#EA3788] focus:bg-white transition-all text-left dir-ltr"
                      required
                    />
                    <Lock className="w-4 h-4 text-gray-400 absolute right-3 top-3.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    تکرار کلمه عبور *
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      value={regPasswordConfirm}
                      onChange={(e) => setRegPasswordConfirm(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#EA3788] focus:bg-white transition-all text-left dir-ltr"
                      required
                    />
                    <Lock className="w-4 h-4 text-gray-400 absolute right-3 top-3.5" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-gradient-to-r from-[#EA3788] to-[#FF6B8B] hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-lg shadow-pink-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>تکمیل ثبت‌نام و ورود به سیستم</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* STEP 4: Success & Logging in */}
            {regStep === 4 && (
              <div className="text-center py-6 space-y-3">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce">
                  <Check className="w-8 h-8" />
                </div>
                <h3 className="text-base font-black text-gray-800">خوش آمدید! ثبت‌نام با موفقیت انجام شد</h3>
                <p className="text-xs text-gray-500">در حال انتقال به حساب کاربری شما...</p>
                <div className="flex justify-center pt-2">
                  <Loader2 className="w-5 h-5 animate-spin text-[#EA3788]" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. PASSWORD LOGIN TAB */}
        {activeTab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                شماره همراه یا ایمیل
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="مثلاً ۰۹۱۲۳۴۵۶۷۸۹ یا admin@beautyshop.ir"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#EA3788] focus:bg-white transition-all text-left dir-ltr placeholder:text-right placeholder:dir-rtl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                کلمه عبور
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#EA3788] focus:bg-white transition-all text-left dir-ltr"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold rounded-xl text-xs shadow-lg shadow-pink-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>ورود به حساب کاربری</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* 3. QUICK OTP LOGIN TAB */}
        {activeTab === 'otp' && (
          <div>
            {devOtpLoginCode && (
              <div className="mb-4 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center justify-between">
                <span>کد آزمایشی: <b className="font-mono text-sm">{devOtpLoginCode}</b></span>
                <span className="text-[10px] bg-amber-200/60 px-2 py-0.5 rounded-md font-bold">شبیه‌ساز api.ir</span>
              </div>
            )}

            {otpLoginStep === 1 ? (
              <form onSubmit={handleOtpLoginSend} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    شماره تلفن همراه
                  </label>
                  <input
                    type="tel"
                    value={otpLoginPhone}
                    onChange={(e) => setOtpLoginPhone(cleanPhoneInput(e.target.value))}
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    maxLength={11}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#EA3788] focus:bg-white transition-all text-left dir-ltr font-mono"
                    required
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    کد یک‌بار مصرف ورود به این شماره پیامک می‌شود.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold rounded-xl text-xs shadow-lg shadow-pink-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>دریافت کد پیامکی</span>
                      <ArrowLeft className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleOtpLoginVerify} className="space-y-4">
                <div className="p-3 bg-gray-50 rounded-2xl flex items-center justify-between text-xs border border-gray-100">
                  <div>
                    <span className="text-gray-500">کد ارسال شده به: </span>
                    <span className="font-mono font-bold text-gray-800">{otpLoginPhone}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOtpLoginStep(1)}
                    className="text-[#EA3788] hover:underline font-bold text-[11px]"
                  >
                    ویرایش شماره
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 text-center">
                    کد تایید ۵ رقمی پیامک‌شده را وارد کنید:
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    value={otpLoginCode}
                    onChange={(e) => setOtpLoginCode(cleanCodeInput(e.target.value))}
                    placeholder="— — — — —"
                    autoFocus
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-[#EA3788]/40 focus:border-[#EA3788] rounded-xl text-lg tracking-widest font-mono text-center focus:outline-none focus:bg-white transition-all"
                    required
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                  {otpLoginTimer > 0 ? (
                    <span className="font-mono text-gray-600">
                      {formatTimer(otpLoginTimer)} تا امکان ارسال مجدد
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOtpLoginSend}
                      disabled={loading}
                      className="text-[#EA3788] hover:underline font-bold flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>ارسال مجدد کد</span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold rounded-xl text-xs shadow-lg shadow-pink-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>تایید و ورود به سایت</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Security badge at bottom */}
        <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-center gap-2 text-[11px] text-gray-400">
          <ShieldCheck className="w-4 h-4 text-[#EA3788]" />
          <span>تمامی تراکنش‌ها و اطلاعات شما رمزنگاری شده و امن هستند</span>
        </div>

      </div>
    </div>
  );
}
