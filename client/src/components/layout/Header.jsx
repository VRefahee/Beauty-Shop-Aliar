import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import { useAuthStore } from '../../store/useAuthStore';
import { searchProducts, getCategories, getSettings } from '../../services/api';
import { formatPrice, toPersianDigits } from '../../utils/formatters';
import {
  Loader2,
  User,
  Shield,
  LogOut,
  ShoppingCart,
  X,
  Search,
  Home,
  ShoppingBag,
  Package,
  Phone,
  ChevronLeft,
  Grid,
} from 'lucide-react';

export default function Header() {
  const navigate = useNavigate();
  const cartItemCount = useCartStore((state) => state.getTotalItems());
  const { isAuthenticated, user, logout } = useAuthStore();

  const [settings, setSettings] = useState({
    storeName: 'بیوتی شاپ',
    phone: '09914226416',
    logo: '/demo-assets/logo.png',
  });
  const [categories, setCategories] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [showMobileSearchDropdown, setShowMobileSearchDropdown] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  
  const searchRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const userMenuRef = useRef(null);

  // Live AJAX search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      setShowMobileSearchDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await searchProducts(searchQuery);
        if (res.success) {
          setSearchResults(res.results);
          setShowSearchDropdown(true);
          setShowMobileSearchDropdown(true);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchDropdown(false);
      }
      if (mobileSearchRef.current && !mobileSearchRef.current.contains(e.target)) {
        setShowMobileSearchDropdown(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch live store settings and categories
  useEffect(() => {
    getSettings()
      .then((res) => {
        if (res?.settings) {
          setSettings((prev) => ({ ...prev, ...res.settings }));
        }
      })
      .catch((err) => console.error('Failed to load header settings:', err));

    getCategories()
      .then((res) => {
        if (res?.categories && res.categories.length > 0) {
          setCategories(res.categories);
        }
      })
      .catch((err) => console.error('Failed to load header categories:', err));
  }, []);

  const displayCategories = categories.length > 0 ? categories : [
    { _id: 'cat1', nameFa: 'محصولات آرایشی', slug: 'makeup' },
    { _id: 'cat2', nameFa: 'مراقبت از پوست', slug: 'skin-care' },
    { _id: 'cat3', nameFa: 'مراقبت از مو', slug: 'hair-care' },
    { _id: 'cat4', nameFa: 'عطر و ادکلن', slug: 'fragrance' },
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSearchDropdown(false);
      setShowMobileSearchDropdown(false);
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <>
      {/* Mobile Top Header (Sticky Full-Width, Balanced & Logical) */}
      <header className="lg:hidden sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-pink-100/80 shadow-xs px-3.5 py-2.5">
        {/* Row 1: Right Logo, Left Hotline + Cart Pill */}
        <div className="flex items-center justify-between gap-3 mb-2">
          {/* Right: Selura Beauty Logo */}
          <Link to="/" className="flex items-center gap-2 py-0.5" title={settings.storeName || "سلورا بیوتی"}>
            <img
              src={settings.logo || "/demo-assets/logo.png"}
              alt={settings.storeName || "سلورا بیوتی"}
              className="h-10 w-auto max-w-[150px] object-contain drop-shadow-xs"
            />
          </Link>

          {/* Left Actions: Support Hotline & Cart Pill */}
          <div className="flex items-center gap-2">
            <a
              href={`tel:${(settings.phone || '09914226416').replace(/\s+/g, '')}`}
              className="w-10 h-10 bg-white border border-[#FCE7F3] rounded-2xl flex items-center justify-center text-[#EA3788] hover:bg-[#FFF0F6] shadow-xs transition-all"
              aria-label="تماس با پشتیبانی"
              title="تماس با پشتیبانی"
            >
              <Phone className="w-4 h-4" />
            </a>

            <Link
              to="/cart"
              className="h-10 bg-white border border-[#FCE7F3] rounded-2xl px-3 shadow-xs flex items-center gap-2 hover:bg-[#FFF0F6] transition-all"
              aria-label="سبد خرید"
            >
              <div className="w-6 h-6 bg-[#FFF0F6] rounded-lg flex items-center justify-center text-[#EA3788]">
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="16" viewBox="0 0 15 16" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M10.5093 2.58333C10.6086 3.0416 10.6246 3.51036 10.5593 3.96905C12.1861 4.35736 13.4687 5.5792 13.8922 7.15803L13.9541 7.38875C14.396 9.03652 14.2896 10.7774 13.6501 12.3632L13.5749 12.5494C12.8889 14.2504 11.3268 15.4739 9.46648 15.7674L8.86103 15.8629C7.70204 16.0457 6.52016 16.0457 5.36117 15.8629L4.75573 15.7674C2.89541 15.4739 1.33332 14.2504 0.647269 12.5494L0.572158 12.3632C-0.0674077 10.7774 -0.1738 9.03652 0.268158 7.38876L0.330043 7.15803C0.75351 5.5792 2.03609 4.35736 3.66297 3.96905C3.59761 3.51036 3.61357 3.0416 3.7129 2.58333C3.9919 1.29602 5.04961 0.30175 6.38605 0.0705154L6.48103 0.0540814C6.89779 -0.0180271 7.32443 -0.0180271 7.74119 0.0540813L7.83617 0.0705146C9.17261 0.301749 10.2303 1.29602 10.5093 2.58333ZM6.70678 1.279C6.97422 1.23273 7.248 1.23273 7.51544 1.279L7.61042 1.29543C8.4314 1.43748 9.08115 2.04826 9.25254 2.83906C9.3176 3.13923 9.33102 3.44592 9.294 3.74706C7.84565 3.55301 6.37657 3.553 4.92823 3.74706C4.8912 3.44592 4.90462 3.13923 4.96968 2.83906C5.14108 2.04826 5.79083 1.43748 6.6118 1.29543L6.70678 1.279Z"
                  />
                </svg>
              </div>
              <span className="text-xs font-black text-gray-800">
                {toPersianDigits(cartItemCount || 0)}
              </span>
            </Link>
          </div>
        </div>

        {/* Row 2: Search Bar */}
        <div className="w-full relative" ref={mobileSearchRef}>
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex items-center w-full bg-[#FAFAFA] focus-within:bg-white border border-[#FCE7F3] focus-within:border-[#EA3788] focus-within:ring-2 focus-within:ring-[#EA3788]/20 rounded-2xl shadow-xs h-11 px-1.5 transition-all"
          >
            {/* Pink Search Icon Button on Right */}
            <button
              type="submit"
              className="w-8 h-8 rounded-xl bg-[#FFF0F6] hover:bg-[#FCE7F3] flex items-center justify-center shrink-0 transition-colors"
              aria-label="جستجو"
            >
              <Search className="w-4 h-4 text-[#EA3788]" />
            </button>

            {/* Input Field */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchQuery.trim() && setShowMobileSearchDropdown(true)}
              placeholder="جستجوی نام محصول، برند و ..."
              className="flex-1 h-full bg-transparent border-none outline-none text-xs text-gray-800 placeholder-gray-400 pr-2.5 pl-2 font-medium"
            />

            {/* Clear / Loader on Left */}
            {isSearching ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#EA3788] shrink-0 ml-1.5" />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setShowMobileSearchDropdown(false);
                }}
                className="text-gray-400 hover:text-gray-600 p-1 shrink-0 ml-1"
                aria-label="پاک کردن"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </form>

          {/* Mobile Search Dropdown */}
          {showMobileSearchDropdown && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 p-2.5 z-50 max-h-72 overflow-y-auto">
              {searchResults.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  {searchResults.map((item) => (
                    <Link
                      key={item._id}
                      to={`/product/${item.slug}`}
                      onClick={() => {
                        setShowMobileSearchDropdown(false);
                        setSearchQuery('');
                      }}
                      className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-pink-50/50 transition-colors"
                    >
                      <img
                        src={item.images?.[0] || '/demo-assets/p-1.png'}
                        alt={item.nameFa}
                        className="w-10 h-10 object-contain rounded-lg border border-gray-100 shrink-0 bg-white"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-xs text-gray-800 truncate">{item.nameFa}</div>
                        <div className="text-[11px] text-beauty-primary font-bold mt-0.5">
                          {formatPrice(item.salePrice || item.price)}
                        </div>
                      </div>
                    </Link>
                  ))}
                  <Link
                    to={`/shop?search=${encodeURIComponent(searchQuery.trim())}`}
                    onClick={() => setShowMobileSearchDropdown(false)}
                    className="text-center py-2 text-xs font-bold text-[#EA3788] hover:bg-pink-50 rounded-xl mt-1 border-t border-gray-100"
                  >
                    مشاهده همه نتایج ({toPersianDigits(searchResults.length)})
                  </Link>
                </div>
              ) : (
                <div className="text-center text-xs text-gray-500 py-3">محصولی با این مشخصات پیدا نشد.</div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Desktop Header */}
      <header className="container hidden lg:block">
        <div className="header-box flex">
        {/* Logo Box */}
        <div className="right-box beauty-box flex items-center justify-center p-2">
          <Link className="logo flex items-center justify-center p-2" to="/" title={settings.storeName || "سلورا بیوتی"}>
            <img 
              src={settings.logo || "/demo-assets/logo.png"} 
              alt={settings.storeName || "سلورا بیوتی"} 
              className="max-h-20 max-w-[170px] w-auto h-auto object-contain transition-transform duration-300 hover:scale-105" 
            />
          </Link>
        </div>

        {/* Middle Box */}
        <div className="middle-box beauty-box items-center">
          <div className="search-box-wrap w-full max-w-[458px] mx-auto" ref={searchRef}>
            <form onSubmit={handleSearchSubmit} className="search-box mx-auto">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.trim() && setShowSearchDropdown(true)}
                placeholder="جستجوی نام محصول، برند و ..."
              />
              <button className="search-btn" type="submit">
                {isSearching ? <Loader2 className="w-4 h-4 animate-spin text-beauty-primary" /> : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path fillRule="evenodd" clipRule="evenodd" d="M9.32084 1.47357C7.94073 1.14984 6.50444 1.14984 5.12433 1.47357C3.31288 1.89848 1.89848 3.31287 1.47357 5.12433C1.14984 6.50444 1.14984 7.94073 1.47357 9.32084C1.89848 11.1323 3.31288 12.5467 5.12433 12.9716C6.50444 13.2953 7.94073 13.2953 9.32084 12.9716C11.1323 12.5467 12.5467 11.1323 12.9716 9.32084C13.2953 7.94073 13.2953 6.50444 12.9716 5.12433C12.5467 3.31288 11.1323 1.89848 9.32084 1.47357ZM4.84326 0.27532C6.40824 -0.0917733 8.03693 -0.0917736 9.60191 0.27532C11.8685 0.80698 13.6382 2.57672 14.1698 4.84326C14.5369 6.40824 14.5369 8.03693 14.1698 9.60191C13.9528 10.5274 13.5292 11.3701 12.9497 12.0795L15.8198 14.9495C16.0601 15.1898 16.0601 15.5794 15.8198 15.8198C15.5794 16.0601 15.1898 16.0601 14.9495 15.8198L12.0795 12.9497C11.3701 13.5292 10.5274 13.9528 9.60191 14.1699C8.03693 14.5369 6.40824 14.5369 4.84326 14.1698C2.57672 13.6382 0.806981 11.8685 0.275321 9.60191C-0.0917737 8.03693 -0.0917737 6.40824 0.275321 4.84326C0.806981 2.57671 2.57672 0.806979 4.84326 0.27532Z" fill="#000"/>
                  </svg>
                )}
              </button>
            </form>
            {showSearchDropdown && (
              <div className="ajax-search-results" style={{ display: 'block', position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', padding: '16px', marginTop: '8px' }}>
                <div className="search-results-body">
                  {searchResults.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {searchResults.map((item) => (
                        <Link
                          key={item._id}
                          to={`/product/${item.slug}`}
                          onClick={() => setShowSearchDropdown(false)}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50"
                        >
                          <img src={item.images?.[0]} alt={item.nameFa} className="w-12 h-12 object-contain rounded-lg" />
                          <div>
                            <div className="font-bold text-sm">{item.nameFa}</div>
                            <div className="text-xs text-beauty-primary font-bold mt-1">{formatPrice(item.salePrice || item.price)}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-sm text-gray-500 py-4">محصولی یافت نشد.</div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="mega-menu-wrapper w-full flex justify-center">
            <ul className="mega-menu justify-center">
              <li className="menu-item current-menu-item"><Link to="/">صفحه اصلی</Link></li>
              <li className="menu-item"><Link to="/shop">فروشگاه محصولات</Link></li>
              <li className="menu-item"><Link to="/order-tracking">پیگیری سفارش</Link></li>
              <li className="menu-item"><Link to="/contact">تماس با ما</Link></li>
            </ul>
          </div>
        </div>

        {/* Left Box */}
        <div className="left-box beauty-box">
          <div className="top-row d-flex items-center gap-2">
            {isAuthenticated ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="btn btn-outline-primary btn-logged-in flex items-center gap-1.5"
                  style={{ display: 'flex', alignItems: 'center' }}
                >
                  <span className="truncate max-w-[140px]">{user?.name || 'حساب من'}</span>
                  <i>
                    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="16" viewBox="0 0 13 16" fill="none">
                      <path d="M6.22222 0C4.05854 0 2.30453 1.73969 2.30453 3.88571C2.30453 6.03173 4.05854 7.77143 6.22222 7.77143C8.3859 7.77143 10.1399 6.03173 10.1399 3.88571C10.1399 1.73969 8.3859 0 6.22222 0Z" fill="#000"/>
                      <path d="M8.53418 9.50014C7.00257 9.2577 5.44187 9.2577 3.91026 9.50014L3.74609 9.52613C1.58798 9.86774 0 11.714 0 13.8816C0 15.0516 0.956233 16 2.1358 16H10.3086C11.4882 16 12.4444 15.0516 12.4444 13.8816C12.4444 11.714 10.8565 9.86774 8.69836 9.52613L8.53418 9.50014Z" fill="#000"/>
                    </svg>
                  </i>
                </button>

                {userMenuOpen && (
                  <div
                    className="absolute left-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 text-right text-xs animate-in fade-in"
                    style={{ position: 'absolute', left: 0, top: '100%', zIndex: 60, minWidth: '175px' }}
                  >
                    <div className="px-3.5 py-2 border-b border-gray-100">
                      <div className="font-bold text-gray-800 truncate">{user?.name}</div>
                      <div className="text-[10px] text-gray-400 font-mono mt-0.5">{user?.phone}</div>
                    </div>

                    <Link
                      to="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 text-gray-700 hover:bg-pink-50 hover:text-[#EA3788] transition-colors"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>حساب کاربری من</span>
                    </Link>

                    {user?.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-purple-600 hover:bg-purple-50 font-bold transition-colors"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>پنل مدیریت سایت</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-rose-600 hover:bg-rose-50 transition-colors border-t border-gray-100 mt-1"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>خروج از حساب</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn btn-outline-primary btn-logged-in">
                <span>ورود و عضویت</span>
                <i>
                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="16" viewBox="0 0 13 16" fill="none">
                    <path d="M6.22222 0C4.05854 0 2.30453 1.73969 2.30453 3.88571C2.30453 6.03173 4.05854 7.77143 6.22222 7.77143C8.3859 7.77143 10.1399 6.03173 10.1399 3.88571C10.1399 1.73969 8.3859 0 6.22222 0Z" fill="#000"/>
                    <path d="M8.53418 9.50014C7.00257 9.2577 5.44187 9.2577 3.91026 9.50014L3.74609 9.52613C1.58798 9.86774 0 11.714 0 13.8816C0 15.0516 0.956233 16 2.1358 16H10.3086C11.4882 16 12.4444 15.0516 12.4444 13.8816C12.4444 11.714 10.8565 9.86774 8.69836 9.52613L8.53418 9.50014Z" fill="#000"/>
                  </svg>
                </i>
              </Link>
            )}

            <div className="btn-group mini-cart-wrap">
              <Link to="/cart" className="mini-cart btn btn-outline-primary">
                <span className="count">{toPersianDigits(cartItemCount)}</span>
                <i>
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="16" viewBox="0 0 15 16" fill="none">
                    <path fillRule="evenodd" clipRule="evenodd" d="M10.5093 2.58333C10.6086 3.0416 10.6246 3.51036 10.5593 3.96905C12.1861 4.35736 13.4687 5.5792 13.8922 7.15803L13.9541 7.38875C14.396 9.03652 14.2896 10.7774 13.6501 12.3632L13.5749 12.5494C12.8889 14.2504 11.3268 15.4739 9.46648 15.7674L8.86103 15.8629C7.70204 16.0457 6.52016 16.0457 5.36117 15.8629L4.75573 15.7674C2.89541 15.4739 1.33332 14.2504 0.647269 12.5494L0.572158 12.3632C-0.0674077 10.7774 -0.1738 9.03652 0.268158 7.38876L0.330043 7.15803C0.75351 5.5792 2.03609 4.35736 3.66297 3.96905C3.59761 3.51036 3.61357 3.0416 3.7129 2.58333C3.9919 1.29602 5.04961 0.30175 6.38605 0.0705154L6.48103 0.0540814C6.89779 -0.0180271 7.32443 -0.0180271 7.74119 0.0540813L7.83617 0.0705146C9.17261 0.301749 10.2303 1.29602 10.5093 2.58333ZM6.70678 1.279C6.97422 1.23273 7.248 1.23273 7.51544 1.279L7.61042 1.29543C8.4314 1.43748 9.08115 2.04826 9.25254 2.83906C9.3176 3.13923 9.33102 3.44592 9.294 3.74706C7.84565 3.55301 6.37657 3.553 4.92823 3.74706C4.8912 3.44592 4.90462 3.13923 4.96968 2.83906C5.14108 2.04826 5.79083 1.43748 6.6118 1.29543L6.70678 1.279Z" fill="#000"/>
                  </svg>
                </i>
              </Link>
            </div>
          </div>

          <a
            href={`tel:${(settings.phone || '09914226416').replace(/\s+/g, '')}`}
            className="btn-support btn btn-outline-primary"
            title="تماس با پشتیبانی بیوتی شاپ"
          >
            <span>پشتیبانی</span>
            <b>{toPersianDigits(settings.phone || '0991 422 6416')}</b>
            <i>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="15" viewBox="0 0 16 15" fill="none">
                <path fillRule="evenodd" clipRule="evenodd" d="M6.76695 1.37057C7.58083 1.20478 8.41917 1.20478 9.23305 1.37057C11.9576 1.92557 14.0533 4.0695 14.6181 6.76185C14.2901 6.5988 13.9213 6.50724 13.5313 6.50724C13.2425 6.50724 12.9551 6.54763 12.6773 6.62726L12.4624 6.68884C11.2261 7.04318 10.2919 8.0719 10.0467 9.34905C9.90663 10.0786 9.90663 10.8286 10.0467 11.5582C10.2919 12.8353 11.2261 13.8641 12.4624 14.2184L12.6773 14.28C12.9551 14.3596 13.2425 14.4 13.5313 14.4C14.8947 14.4 16 13.2808 16 11.9003L16 7.9398L15.9806 7.65278C15.73 3.95306 13.0663 0.88021 9.47579 0.14882C8.50169 -0.0496067 7.49831 -0.0496067 6.52421 0.14882C2.93374 0.88021 0.270048 3.95306 0.0194419 7.65278L0 7.9398L4.01032e-06 11.9003C-3.76579e-06 13.2808 1.10527 14.4 2.46869 14.4C2.75747 14.4 3.04487 14.3596 3.32273 14.28L3.53759 14.2184C4.77394 13.8641 5.70811 12.8353 5.9533 11.5582C6.09336 10.8286 6.09336 10.0786 5.9533 9.34905C5.70811 8.0719 4.77394 7.04318 3.53759 6.68884L3.32273 6.62726C3.04487 6.54763 2.75747 6.50724 2.46869 6.50724C2.07872 6.50724 1.70986 6.5988 1.38195 6.76184C1.94672 4.0695 4.04237 1.92557 6.76695 1.37057Z" fill="#EA3788"/>
              </svg>
            </i>
          </a>
        </div>
      </div>
      <div className="backdrop"></div>
    </header>
  </>
);
}
