import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getSettings } from '../../services/api';

export default function Footer() {
  const [settings, setSettings] = useState({
    storeName: 'بیوتی شاپ',
    logo: '/demo-assets/logo.png',
    footerText: 'فروشگاه لوازم آرایشی ما با هدف ارائه محصولات باکیفیت و اورجینال در حوزه زیبایی و سلامت تاسیس شده است. ما به دنبال ایجاد تجربه‌ای دلپذیر و رضایت‌بخش برای مشتریان خود هستیم، و با ارائه محصولاتی از برندهای معتبر و محبوب جهانی، به نیازهای مختلف شما پاسخ می‌دهیم.',
    phone: '09914226416',
    phone2: '',
    email: 'aylarqnbry48@gmail.com',
    rubika: '@selurabeauty',
    instagram: 'selura.beauty',
    telegram: '@selurabeauty',
    address: 'تهران، خیابان ولیعصر، بالاتر از میدان ونک، خیابان میرداماد، پلاک ۱۵۵، طبقه اول',
    appWindowsUrl: '#',
    appMacUrl: '#',
    appAndroidUrl: '#',
    appIosUrl: '#',
    enamadUrl: 'https://trustseal.enamad.ir/?id=7863246&Code=m64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR',
    enamadImg: 'https://trustseal.enamad.ir/logo.aspx?id=7863246&Code=m64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR',
    samandehiUrl: '#',
    samandehiImg: '/demo-assets/samandehi.png',
    copyrightText: 'تمامی حقوق این وبسایت متعلق به فروشگاه لوازم آرایشی و بهداشتی بیوتی شاپ می باشد.',
  });

  useEffect(() => {
    const fetchFooterSettings = async () => {
      try {
        const res = await getSettings();
        if (res.settings) {
          setSettings((prev) => ({
            ...prev,
            ...res.settings,
          }));
        }
      } catch (err) {
        console.error('Failed to load footer settings:', err);
      }
    };
    fetchFooterSettings();
  }, []);

  // Extract clean URL if raw HTML or empty
  const getCleanUrl = (url, fallback) => {
    if (!url || url === '#') return fallback;
    const match = url.match(/href=['"]([^'"]+)['"]/i);
    return match ? match[1] : url;
  };

  const getCleanImg = (img, fallback) => {
    if (!img) return fallback;
    const match = img.match(/src=['"]([^'"]+)['"]/i);
    return match ? match[1] : img;
  };

  const enamadTargetUrl = getCleanUrl(
    settings.enamadUrl,
    'https://trustseal.enamad.ir/?id=7863246&Code=m64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR'
  );

  const enamadImgSrc = getCleanImg(
    settings.enamadImg,
    'https://trustseal.enamad.ir/logo.aspx?id=7863246&Code=m64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR'
  );

  const enamadCode = settings.enamadCode || 'm64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR';

  const developerCredit = (
    <>
      <span>طراحی و ساخت: </span>
      <a
        href="https://github.com/VRefahee"
        target="_blank"
        rel="noopener noreferrer"
        title="vajiheh"
        style={{
          color: 'inherit',
          textDecoration: 'none',
          transition: 'color 0.2s ease',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255, 255, 255, 0.7)')}
        onMouseLeave={(e) => (e.currentTarget.style.color = 'inherit')}
      >
        vajiheh
      </a>
    </>
  );

  return (
    <footer className="container">
      <div className="lines"></div>
      <div className="d-flex flex-wrap inner">
        
        {/* Row 1: Logo, Menus, Contact */}
        <div className="col-12 row1">
          <div className="d-flex">
            <div className="footer-text-col">
              <Link to="/" className="logo block mb-3" title={settings.storeName || "سلورا بیوتی"}>
                <img src={settings.logo || '/demo-assets/logo.png'} alt={settings.storeName || "سلورا بیوتی"} className="max-h-24 max-w-[190px] w-auto h-auto object-contain" />
              </Link>
              <div className="footer-text">
                {settings.footerText}
              </div>
            </div>

            <div className="footer-menu-col">
              <div className="footer-menu">
                <div className="title-box">
                  <b className="title">دسترسی سریع</b>
                  <span className="subtitle">Quick Access</span>
                </div>
                <div className="footer-menu-wrapper">
                  <ul className="footer-menu">
                    <li className="menu-item"><Link to="/">صفحه اصلی</Link></li>
                    <li className="menu-item"><Link to="/shop">دسته بندی محصولات</Link></li>
                    <li className="menu-item"><Link to="/order-tracking">پیگیری سفارشات</Link></li>
                    <li className="menu-item"><Link to="/payment-terms">شرایط و روش‌های پرداخت</Link></li>
                    <li className="menu-item"><Link to="/shipping-terms">شرایط و روش‌های ارسال</Link></li>
                    <li className="menu-item"><Link to="/return-policy">شرایط تست و مرجوعی</Link></li>
                    <li className="menu-item"><Link to="/contact">تماس با ما</Link></li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="footer-menu-col left">
              <div className="footer-menu">
                <div className="title-box">
                  <b className="title">حساب کاربری</b>
                  <span className="subtitle">Account</span>
                </div>
                <div className="footer-menu-wrapper">
                  <ul className="footer-menu">
                    <li className="menu-item"><Link to="/login">ورود و ثبت نام</Link></li>
                    <li className="menu-item"><Link to="/profile">مدیریت حساب</Link></li>
                    <li className="menu-item"><Link to="/cart">سبد خرید</Link></li>
                    <li className="menu-item"><Link to="/order-tracking">پیگیری سفارشات</Link></li>
                    <li className="menu-item"><Link to="/profile">تاریخچه خرید</Link></li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="footer-contact-col">
              <div className="title-box">
                <b className="title">اطلاعات تماس</b>
                <span className="subtitle">Contact Information</span>
              </div>
              <div className="address-box">
                {settings.showAddress && settings.address && (
                  <div className="address">
                    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="16" viewBox="0 0 13 16" fill="none">
                      <path fillRule="evenodd" clipRule="evenodd" d="M6.4 0C2.86538 0 0 3.20207 0 6.8C0 10.3697 2.04266 14.2499 5.22965 15.7396C5.97259 16.0868 6.82741 16.0868 7.57035 15.7396C10.7573 14.2499 12.8 10.3697 12.8 6.8C12.8 3.20207 9.93462 0 6.4 0ZM6.4 8C7.28366 8 8 7.28366 8 6.4C8 5.51634 7.28366 4.8 6.4 4.8C5.51634 4.8 4.8 5.51634 4.8 6.4C4.8 7.28366 5.51634 8 6.4 8Z" fill="var(--white-color)"/>
                    </svg>
                    <span>{settings.address}</span>
                  </div>
                )}
                <div className="phone">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M10.1722 10.7728L9.80323 11.1612C9.80323 11.1612 8.92619 12.0846 6.53223 9.56419C4.13827 7.04381 5.01532 6.12044 5.01532 6.12044L5.24768 5.87581C5.82008 5.27318 5.87404 4.30565 5.37464 3.59932L4.35307 2.15445C3.73496 1.28022 2.54056 1.16474 1.83208 1.91062L0.560492 3.24937C0.209201 3.61922 -0.0262065 4.09865 0.00233933 4.63049C0.0753711 5.99113 0.65679 8.91864 3.9011 12.3343C7.34157 15.9565 10.5697 16.1004 11.8898 15.9701C12.3073 15.9289 12.6705 15.7037 12.9631 15.3956L14.1139 14.184C14.8908 13.3662 14.6717 11.964 13.6778 11.3919L12.13 10.501C11.4774 10.1254 10.6823 10.2358 10.1722 10.7728Z" fill="var(--white-color)"/>
                    <path d="M8.31159 0.510249C8.36522 0.178993 8.67837 -0.0457184 9.00962 0.00791058C9.03013 0.0118355 9.0961 0.0241661 9.13067 0.0318645C9.19979 0.0472597 9.29622 0.0709626 9.41645 0.105982C9.65688 0.176012 9.99277 0.291379 10.3959 0.476201C11.203 0.846234 12.2771 1.49354 13.3917 2.60812C14.5063 3.72271 15.1536 4.7968 15.5236 5.60392C15.7084 6.00706 15.8238 6.34294 15.8938 6.58337C15.9289 6.7036 15.9526 6.80003 15.968 6.86916C15.9757 6.90373 15.9813 6.93148 15.9852 6.95199L15.9899 6.97726C16.0435 7.30852 15.8208 7.63461 15.4896 7.68824C15.1593 7.74172 14.8481 7.51809 14.7931 7.18839C14.7915 7.17954 14.7868 7.15575 14.7818 7.13332C14.7718 7.08845 14.7545 7.0173 14.7271 6.92321C14.6723 6.73498 14.5771 6.45521 14.419 6.11036C14.1032 5.42149 13.5353 4.47024 12.5324 3.4674C11.5296 2.46457 10.5783 1.89666 9.88947 1.58085C9.54461 1.42275 9.26485 1.32753 9.07662 1.2727C8.98252 1.24529 8.86425 1.21815 8.81938 1.20815C8.48967 1.15321 8.25811 0.84056 8.31159 0.510249Z" fill="var(--white-color)"/>
                  </svg>
                  <span>
                    <a href={`tel:${settings.phone}`}>{settings.phone}</a>
                    {settings.phone2 && (
                      <a href={`tel:${settings.phone2}`}>{settings.phone2}</a>
                    )}
                  </span>
                </div>
                {settings.email && (
                  <div className="mail">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="13" viewBox="0 0 16 13" fill="none">
                      <path fillRule="evenodd" clipRule="evenodd" d="M0.937258 0.937258C0 1.87452 0 3.38301 0 6.4C0 9.41699 0 10.9255 0.937258 11.8627C1.87452 12.8 3.38301 12.8 6.4 12.8H9.6C12.617 12.8 14.1255 12.8 15.0627 11.8627C16 10.9255 16 9.41699 16 6.4C16 3.38301 16 1.87452 15.0627 0.937258C14.1255 0 12.617 0 9.6 0H6.4C3.38301 0 1.87452 0 0.937258 0.937258ZM13.2609 2.81589C13.4731 3.07046 13.4387 3.44879 13.1841 3.66093L11.4269 5.12525C10.7178 5.71618 10.1431 6.19514 9.63586 6.52138C9.10746 6.86122 8.59286 7.0759 8 7.0759C7.40714 7.0759 6.89254 6.86122 6.36414 6.52138C5.85689 6.19514 5.28217 5.71619 4.57308 5.12526L2.81589 3.66093C2.56132 3.44879 2.52693 3.07046 2.73907 2.81589C2.95121 2.56132 3.32954 2.52693 3.58411 2.73907L5.31123 4.17833C6.05759 4.8003 6.57578 5.23073 7.01327 5.5121C7.43675 5.78447 7.72394 5.8759 8 5.8759C8.27606 5.8759 8.56325 5.78447 8.98673 5.5121C9.42422 5.23073 9.9424 4.8003 10.6888 4.17833L12.4159 2.73907C12.6705 2.52693 13.0488 2.56132 13.2609 2.81589Z" fill="var(--white-color)"/>
                    </svg>
                    <span><a href={`mailto:${settings.email}`}>{settings.email}</a></span>
                  </div>
                )}

                {/* Social Networks: Instagram, Telegram, Rubika */}
                {(settings.instagram || settings.telegram || settings.rubika) && (
                  <div className="social-links-footer flex items-center gap-2 mt-2 pt-2 border-t border-white/15">
                    {settings.instagram && (
                      <a
                        href={`https://instagram.com/${settings.instagram.replace('@', '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#EA3788] text-white text-[11px] transition-colors"
                        title={`اینستاگرام: ${settings.instagram}`}
                      >
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                        </svg>
                        <span>اینستاگرام</span>
                      </a>
                    )}
                    {settings.telegram && (
                      <a
                        href={`https://t.me/${settings.telegram.replace('@', '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#229ED9] text-white text-[11px] transition-colors"
                        title={`تلگرام: ${settings.telegram}`}
                      >
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.16l-1.97 9.28c-.15.65-.53.81-1.08.51l-3-2.21-1.45 1.4c-.16.16-.3.3-.61.3l.22-3.05 5.56-5.02c.24-.22-.05-.34-.38-.13l-6.87 4.33-2.96-.92c-.64-.2-.66-.64.13-.95l11.57-4.46c.54-.2 1.01.13.86.92z"/>
                        </svg>
                        <span>تلگرام</span>
                      </a>
                    )}
                    {settings.rubika && (
                      <a
                        href={`https://rubika.ir/${settings.rubika.replace('@', '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#7209b7] text-white text-[11px] font-bold transition-colors"
                        title={`روبیکا: ${settings.rubika}`}
                      >
                        <span>روبیکا</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Row 2: Apps and Copyright */}
        <div className="col-xl-6 col-lg-6 col-12 row2">
          <div className="d-flex">
            <div className="title-box">
              <b className="title">دانلود اپلیکیشن</b>
              <span className="subtitle">Application Download</span>
            </div>
            <div className="app-ver-1 app-box">
              <div className="app-ver-title">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M4.09756 10.2439C2.16595 10.2439 1.20015 10.2439 0.600074 9.64383C0.211282 9.25504 0.0743906 8.71272 0.0261924 7.85366H13.6323C13.5841 8.71272 13.4473 9.25504 13.0585 9.64383C12.4584 10.2439 11.4926 10.2439 9.56098 10.2439H7.34146V12.9756H9.56098C9.84385 12.9756 10.0732 13.2049 10.0732 13.4878C10.0732 13.7707 9.84385 14 9.56098 14H4.09756C3.81468 14 3.58537 13.7707 3.58537 13.4878C3.58537 13.2049 3.81468 12.9756 4.09756 12.9756H6.31707V10.2439H4.09756Z" fill="white"/>
                  <path d="M5.46341 0H8.19512C10.7706 0 12.0583 0 12.8584 0.800099C13.6585 1.6002 13.6585 2.88794 13.6585 5.46341V6.14634C13.6585 6.52306 13.6585 6.86304 13.6541 7.17073H0.00445124C-2.79851e-08 6.86304 0 6.52306 0 6.14634V5.46341C0 2.88794 0 1.6002 0.800099 0.800099C1.6002 0 2.88794 0 5.46341 0Z" fill="white"/>
                </svg> 
                <span className="title">نسخه دسکتاپ</span>
              </div>
              <div className="apps">
                <a className="btn btn-dark" href={settings.appWindowsUrl || '#'} target="_blank" rel="noopener noreferrer"><span>Windows</span></a>
                <a className="btn btn-dark" href={settings.appMacUrl || '#'} target="_blank" rel="noopener noreferrer"><span>Mac</span></a>
              </div>
            </div>
            <div className="app-ver-2 app-box">
              <div className="app-ver-title">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="14" viewBox="0 0 12 14" fill="none">
                  <path fillRule="evenodd" clipRule="evenodd" d="M5.63611 2.03078e-07H5.56389C4.38773 -9.91161e-06 3.45612 -1.79216e-05 2.72703 0.0997162C1.97668 0.202358 1.36935 0.41862 0.890396 0.905926C0.411444 1.39323 0.198889 2.01115 0.0980067 2.77459C-1.76144e-05 3.5164 -9.7417e-06 4.46425 1.99596e-07 5.66093V8.33906C-9.7417e-06 9.53574 -1.76144e-05 10.4836 0.0980067 11.2254C0.198889 11.9888 0.411444 12.6068 0.890396 13.0941C1.36935 13.5814 1.97668 13.7976 2.72703 13.9003C3.45612 14 4.38771 14 5.56387 14H5.6361C6.81226 14 7.74388 14 8.47298 13.9003C9.22333 13.7976 9.83065 13.5814 10.3096 13.0941C10.7886 12.6068 11.0011 11.9888 11.102 11.2254C11.2 10.4836 11.2 9.53576 11.2 8.33909V5.66094C11.2 4.46427 11.2 3.5164 11.102 2.77459C11.0011 2.01115 10.7886 1.39323 10.3096 0.905926C9.83065 0.41862 9.22333 0.202358 8.47298 0.0997162C7.74388 -1.79216e-05 6.81228 -9.91161e-06 5.63611 2.03078e-07ZM3.2 11.5581C3.2 11.2884 3.4149 11.0698 3.68 11.0698H7.52C7.7851 11.0698 8 11.2884 8 11.5581C8 11.8279 7.7851 12.0465 7.52 12.0465H3.68C3.4149 12.0465 3.2 11.8279 3.2 11.5581Z" fill="white"/>
                </svg> 
                <span className="title">نسخه موبایل</span>
              </div>
              <div className="apps">
                <a className="btn btn-dark" href={settings.appAndroidUrl || '#'} target="_blank" rel="noopener noreferrer"><span>Android</span></a>
                <a className="btn btn-dark" href={settings.appIosUrl || '#'} target="_blank" rel="noopener noreferrer"><span>IOS</span></a>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-6 col-lg-6 col-12 row2 last">
          <div className="d-flex">
            <div className="title-box">
              <b className="title">مجوز ها</b>
              <span className="subtitle">License</span>
            </div>
            <div className="licenses">
              <a
                referrerPolicy="origin"
                target="_blank"
                href={enamadTargetUrl}
                title="نماد تجارت الکترونیکی سلورا بیوتی"
                className="license-card"
              >
                <img
                  referrerPolicy="origin"
                  src={enamadImgSrc}
                  alt="نماد تجارت الکترونیکی اینماد"
                  code={enamadCode}
                  style={{ cursor: 'pointer' }}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/demo-assets/enamad.png';
                  }}
                />
              </a>
              {settings.samandehiUrl && settings.samandehiUrl !== '#' && (
                <a
                  href={settings.samandehiUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="نشان ملی ثبت رسانه‌های دیجیتال (ساماندهی)"
                  className="license-card"
                >
                  <img
                    src={settings.samandehiImg || '/demo-assets/samandehi.png'}
                    alt="نشان ساماندهی"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/demo-assets/samandehi.png';
                    }}
                  />
                </a>
              )}
              {/* BitPay Trust Badge */}
              <a
                href={settings.bitpayUrl || 'https://bitpay.ir/certificate-989750-selurabeauty.ir'}
                target="_blank"
                rel="noopener noreferrer"
                title="نماد اعتماد درگاه پرداخت اینترنتی بیت‌پی (شاپرک) - سلورا بیوتی"
                className="license-card"
              >
                <img
                  src={settings.bitpayImg || 'https://bitpay.ir/theme/public/images/trusted-logo.svg'}
                  alt="نماد اعتماد بیت‌پی"
                  style={{ cursor: 'pointer', maxHeight: '55px', width: 'auto' }}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/demo-assets/bitpay-trust.svg';
                  }}
                />
              </a>
            </div>
            <div className="copyright lg:hidden">
              <div>
                {settings.copyrightText || (
                  <>تمامی حقوق این وبسایت متعلق به فروشگاه لوازم آرایشی و بهداشتی <b>بیوتی شاپ</b> می باشد.</>
                )}
              </div>
              <div
                style={{
                  marginTop: '6px',
                  fontSize: '11px',
                  lineHeight: '18px',
                  color: 'rgba(255, 255, 255, 0.26)',
                  fontWeight: 300,
                }}
              >
                {developerCredit}
              </div>
            </div>
          </div>
        </div>

        {/* Desktop-Only Bottom Copyright & Subtle Developer Credit */}
        <div
          className="hidden lg:flex flex-col items-center justify-center col-12"
          style={{
            marginTop: '32px',
            marginBottom: '-34px',
            paddingTop: '20px',
            borderTop: '1px solid var(--footer-color-10)',
            background: 'var(--footer-bg-color, #303030)',
            position: 'relative',
            zIndex: 2,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: '13px',
              fontWeight: 300,
              lineHeight: '21px',
              color: 'var(--footer-color-70)',
            }}
          >
            {settings.copyrightText || (
              <>تمامی حقوق این وبسایت متعلق به فروشگاه لوازم آرایشی و بهداشتی <b>بیوتی شاپ</b> می باشد.</>
            )}
          </div>
          <div
            style={{
              marginTop: '6px',
              fontSize: '11px',
              lineHeight: '18px',
              color: 'rgba(255, 255, 255, 0.24)',
              fontWeight: 300,
            }}
          >
            {developerCredit}
          </div>
        </div>
      </div>
    </footer>
  );
}
