import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    storeName: {
      type: String,
      default: 'سلورا بیوتی',
    },
    storeSubtitle: {
      type: String,
      default: 'فروشگاه لوازم آرایشی، بهداشتی و مراقبت از پوست',
    },
    phone: {
      type: String,
      default: '09914226416',
    },
    email: {
      type: String,
      default: 'aylarqnbry48@gmail.com',
    },
    rubika: {
      type: String,
      default: '@selurabeauty',
    },
    instagram: {
      type: String,
      default: 'selura.beauty',
    },
    telegram: {
      type: String,
      default: '@selurabeauty',
    },
    address: {
      type: String,
      default: '',
    },
    showAddress: {
      type: Boolean,
      default: false,
    },
    logo: {
      type: String,
      default: '/demo-assets/logo.png',
    },
    footerText: {
      type: String,
      default: 'فروشگاه لوازم آرایشی ما با هدف ارائه محصولات باکیفیت و اورجینال در حوزه زیبایی و سلامت تاسیس شده است. ما به دنبال ایجاد تجربه‌ای دلپذیر و رضایت‌بخش برای مشتریان خود هستیم، و با ارائه محصولاتی از برندهای معتبر و محبوب جهانی، به نیازهای مختلف شما پاسخ می‌دهیم.',
    },
    phone2: {
      type: String,
      default: '',
    },
    appWindowsUrl: {
      type: String,
      default: '#',
    },
    appMacUrl: {
      type: String,
      default: '#',
    },
    appAndroidUrl: {
      type: String,
      default: '#',
    },
    appIosUrl: {
      type: String,
      default: '#',
    },
    enamadUrl: {
      type: String,
      default: 'https://trustseal.enamad.ir/?id=7863246&Code=m64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR',
    },
    enamadImg: {
      type: String,
      default: 'https://trustseal.enamad.ir/logo.aspx?id=7863246&Code=m64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR',
    },
    enamadCode: {
      type: String,
      default: 'm64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR',
    },
    samandehiUrl: {
      type: String,
      default: '#',
    },
    samandehiImg: {
      type: String,
      default: '/demo-assets/samandehi.png',
    },
    bitpayUrl: {
      type: String,
      default: 'https://bitpay.ir/certificate-989750-selurabeauty.ir',
    },
    bitpayImg: {
      type: String,
      default: 'https://bitpay.ir/theme/public/images/trusted-logo.svg',
    },
    copyrightText: {
      type: String,
      default: 'تمامی حقوق این وبسایت متعلق به فروشگاه لوازم آرایشی و بهداشتی سلورا بیوتی می باشد.',
    },
    siteUrl: {
      type: String,
      default: 'https://selurabeauty.ir',
    },
    googleSiteVerification: {
      type: String,
      default: '',
    },
    metaDescription: {
      type: String,
      default: 'فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی - خرید آنلاین انواع لوازم آرایشی، مراقبت پوست و مو اورجینال با ضمانت اصالت کالا و ارسال سریع به سراسر کشور.',
    },
    metaKeywords: {
      type: String,
      default: 'لوازم آرایشی, مراقبت پوست, مراقبت مو, سلورا بیوتی, خرید لوازم آرایشی اصل, کرم پودر, ریمل, رژ لب, ضد آفتاب',
    },
    shippingFee: {
      type: Number,
      default: 160000,
    },
    freeShippingThreshold: {
      type: Number,
      default: 1500000,
    },
    // TorobPay CPG Configuration
    torobpayEnabled: {
      type: Boolean,
      default: true,
    },
    torobpayBaseUrl: {
      type: String,
      default: 'https://cpg.torobpay.com',
    },
    torobpayClientId: {
      type: String,
      default: '',
    },
    torobpayClientSecret: {
      type: String,
      default: '',
    },
    torobpayUsername: {
      type: String,
      default: '',
    },
    torobpayPassword: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const Setting = mongoose.model('Setting', settingSchema);
export default Setting;
