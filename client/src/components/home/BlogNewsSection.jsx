import React, { useState } from 'react';
import { Calendar, ArrowLeft, X, Newspaper, Clock, Tag, Sparkles, BookOpen, Search } from 'lucide-react';
import { toPersianDigits } from '../../utils/formatters';

export default function BlogNewsSection() {
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [showAllModal, setShowAllModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const articles = [
    {
      id: 1,
      category: 'اطلاعیه مهم',
      categorySlug: 'announcement',
      badgeClass: 'bg-rose-50 text-rose-600 border-rose-200',
      readTime: '۳ دقیقه',
      title: 'آغاز ارسال فوری و ضمانت اصالت ۱۰۰٪ محصولات فروشگاه آیلار',
      subtitle: 'تمامی سفارش‌ها با بسته‌بندی ایمن ضدضربه و ضمانت بازگشت وجه ارسال می‌شوند',
      date: '۲۵ اسفند ۱۴۰۴',
      image: '/uploads/blog/post-1-announcement.jpg',
      author: 'روابط عمومی آیلار',
      content: [
        'فروشگاه تخصصی زیبایی آیلار مفتخر است اعلام نماید که کلیه محصولات آرایشی، مراقبت از پوست و مو به صورت مستقیم از واردکنندگان اصلی و معتبرترین برندهای جهانی (مک، نیوا، اسنس، دوسه، بایوآکوا، فلورمار و مورلی) تهیه شده و با تضمین ۱۰۰٪ اصالت فیزیکی تقدیم مشتریان محترم می‌گردد.',
        'جهت آسایش خاطر همراهان گرامی، تمامی سفارش‌ها پس از کنترل کیفی چندمرحله‌ای در انبار، در بسته‌بندی‌های اختصاصی و حباب‌دار ضدضربه قرار گرفته و از طریق پست پیشتاز در سریع‌ترین زمان ممکن تحویل شرکت پست جمهوری اسلامی ایران می‌گردند.',
        'همچنین در صورت بروز هرگونه مغایرت یا آسیب‌دیدگی حین حمل‌ونقل، امکان عودت کالا ظرف ۷۲ ساعت پس از تحویل مرسوله طبق ضوابط فروشگاه برای خریداران عزیز تضمین شده است.'
      ],
      tags: ['ضمانت اصالت', 'ارسال سریع', 'پست پیشتاز', 'بسته‌بندی ایمن']
    },
    {
      id: 2,
      category: 'آموزش مراقبت پوست',
      categorySlug: 'skincare',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      readTime: '۵ دقیقه',
      title: 'راهنمای جامع روتین مراقبت از پوست؛ ۵ گام اساسی برای داشتن پوستی شفاف',
      subtitle: 'چگونه با پاک‌سازی اصولی، آبرسانی عمیق و ضدآفتاب از پیری زودرس پوست جلوگیری کنیم؟',
      date: '۲۰ اسفند ۱۴۰۴',
      image: '/uploads/blog/post-2-skincare.jpg',
      author: 'تیم بیوتی‌تراپیست آیلار',
      content: [
        'داشتن پوستی شفاف و بدون لک مستلزم شناخت تیپ پوستی و پایبندی به یک روتین روزانه استاندارد است. این روتین از ۵ گام طلایی تشکیل شده است:',
        '۱. پاک‌سازی دو مرحله‌ای (Double Cleansing): شب‌ها ابتدا با میسلار واتر یا روغن پاک‌کننده چربی‌ها و آرایش را حل کنید و سپس با ژل شستشوی ملایم صورت را شستشو دهید.',
        '۲. تنظیم PH با تونر: استفاده از تونرهای فاقد الکل موجب تنظیم چربی طبیعی، کوچک شدن منافذ باز و آماده‌سازی لایه‌های زیرین پوست برای جذب سرم‌ها می‌شود.',
        '۳. سرم‌های آبرسان تخصصی: سرم‌های حاوی هیالورونیک اسید، نیاسینامید و ویتامین C رطوبت پوست را تا ۸ برابر حفظ کرده و خطوط ریز ناشی از بی‌آبی را محو می‌کنند.',
        '۴. کرم مرطوب‌کننده: رطوبت‌رسان مناسب، سد دفاعی پوست را در برابر خشکی، سرما و آلودگی‌های محیطی بازسازی و تقویت می‌نماید.',
        '۵. محافظت با کرم ضدآفتاب: در تمامی فصول سال حتی روزهای ابری، استفاده از ضدآفتاب با SPF حداقل ۵۰ جهت پیشگیری از کک‌ومک، لک‌های پوستی و پیری زودرس ضروری است.'
      ],
      tags: ['روتین پوستی', 'هیالورونیک اسید', 'ضدآفتاب', 'آبرسانی عمیق']
    },
    {
      id: 3,
      category: 'راهنمای آرایشی',
      categorySlug: 'makeup',
      badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
      readTime: '۴ دقیقه',
      title: 'چگونه بهترین رنگ کرم‌پودر و کانسیلر را متناسب با تناژ پوست انتخاب کنیم؟',
      subtitle: 'آموزش تشخیص آندرتون پوست (سرد، گرم یا طبیعی) و راز خوابیدن بی‌نقص آرایش',
      date: '۱۵ اسفند ۱۴۰۴',
      image: '/uploads/blog/post-3-makeup.jpg',
      author: 'میکاپ آرتیست آیلار',
      content: [
        'انتخاب شماره کرم‌پودر یکی از چالش‌های اصلی در خرید اینترنتی محصولات آرایشی است. تفاوت کرم‌پودری که طبیعی جلوه می‌کند با کرم‌پودری که روی صورت ماسیده می‌شود، در تشخیص دقیق «آندرتون» (Undertone) پوست نهفته است:',
        '• تشخیص آندرتون از روی رگ‌های مچ دست: زیر نور طبیعی به رگ‌های داخل مچ نگاه کنید. اگر رگ‌ها مایل به آبی یا بنفش هستند تناژ شما «سرد» (Cool)، اگر متمایل به سبز یا زیتونی هستند «گرم» (Warm) و اگر ترکیبی از هر دو به چشم می‌خورد تناژ شما «طبیعی یا خنثی» (Neutral) است.',
        '• تست خط فک به جای پشت دست: هرگز رنگ کرم‌پودر را روی دست تست نکنید؛ همیشه تست را روی امتداد خط فک و اتصال به گردن انجام دهید تا کرم‌پودر کمترین تفاوت رنگ را با پوست گردن داشته باشد.',
        '• بافت متناسب با جنس پوست: برای پوست‌های چرب و مستعد جوش از کرم‌پودرهای بدون چربی (Oil-Free) با جلوه مات، و برای پوست‌های خشک از فرمولاسیون‌های آبرسان و شاین استفاده کنید.'
      ],
      tags: ['انتخاب کرم‌پودر', 'آندرتون پوست', 'کانسیلر', 'میکاپ روزانه']
    },
    {
      id: 4,
      category: 'جشنواره تخفیف',
      categorySlug: 'offer',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      readTime: '۲ دقیقه',
      title: 'جشنواره بهاره آیلار شاپ؛ تخفیف‌های شگفت‌انگیز روی پرفروش‌ترین‌ها',
      subtitle: 'فرصت استثنایی خرید برندهای اورجینال دوسه، اسنس، نیوا و مک با ارسال رایگان',
      date: '۱۰ اسفند ۱۴۰۴',
      image: '/uploads/blog/post-4-offer.jpg',
      author: 'باشگاه مشتریان آیلار',
      content: [
        'جشنواره فروش ویژه محصولات منتخب فروشگاه آیلار شاپ آغاز شد! در این جشنواره می‌توانید پرطرفدارترین محصولات آرایشی و مراقبتی نظیر کرم‌پودر دوسه اصل، تینت لب و ریمل‌های اسنس، رول‌های ضدتعریق زنانه و مردانه نیوا و ماسک‌های مراقبتی بایوآکوا را با تخفیف‌های ویژه سبد خرید سفارش دهید.',
        'علاوه بر تخفیف‌های شگفت‌انگیز، برای تمامی سفارش‌های بالای ۱ میلیون تومان ارسال رایگان با پست پیشتاز و هدیه اختصاصی در نظر گرفته شده است.',
        'موجودی برخی کالاهای پرتقاضا در این جشنواره محدود است، بنابراین پیشنهاد می‌کنیم سبد خرید خود را در اولین فرصت تکمیل فرمایید.'
      ],
      tags: ['تخفیف بهاره', 'برندهای اصل', 'کد تخفیف', 'ارسال رایگان']
    },
  ];

  const categories = [
    { label: 'همه مطالب', slug: 'all' },
    { label: 'اطلاعیه‌ها', slug: 'announcement' },
    { label: 'آموزش پوست', slug: 'skincare' },
    { label: 'راهنمای آرایشی', slug: 'makeup' },
    { label: 'تخفیف‌ها', slug: 'offer' },
  ];

  const filteredArticles = activeCategory === 'all'
    ? articles
    : articles.filter((a) => a.categorySlug === activeCategory);

  const searchFilteredArticles = articles.filter((a) =>
    a.title.includes(searchQuery) ||
    a.subtitle.includes(searchQuery) ||
    a.tags.some((t) => t.includes(searchQuery))
  );

  return (
    <section className="mb-14">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-beauty-primary/10 text-beauty-primary flex items-center justify-center shrink-0 shadow-sm">
            <Newspaper className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-beauty-charcoal">
                اخبار و مقالات زیبایی
              </h3>
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-pink-50 text-beauty-primary border border-pink-200">
                <Sparkles className="w-3 h-3" />
                آیلار مگ
              </span>
            </div>
            <span className="text-xs font-semibold text-gray-400 font-sans tracking-wide">
              News, Announcements & Beauty Guides
            </span>
          </div>
        </div>

        {/* Categories Tabs & View All Button */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-gray-100 shadow-sm">
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setActiveCategory(cat.slug)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeCategory === cat.slug
                    ? 'bg-beauty-primary text-white shadow-sm'
                    : 'text-gray-500 hover:text-beauty-charcoal hover:bg-gray-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAllModal(true)}
            className="text-xs font-bold text-beauty-primary hover:text-beauty-primary-hover flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-beauty-primary/5 transition-colors shrink-0"
          >
            <span>همه مقالات</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid of Articles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredArticles.slice(0, 3).map((item) => (
          <article
            key={item.id}
            className="bg-white rounded-3xl overflow-hidden border border-beauty-border-dim/40 shadow-sm hover:shadow-xl hover:border-beauty-primary/30 transition-all duration-300 flex flex-col justify-between group"
          >
            <div>
              {/* Image with Aspect Ratio */}
              <div className="aspect-[16/10] overflow-hidden relative bg-beauty-background cursor-pointer" onClick={() => setSelectedArticle(item)}>
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

                {/* Badge Category */}
                <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-[11px] font-black border shadow-sm backdrop-blur-md ${item.badgeClass}`}>
                  {item.category}
                </div>

                {/* Reading time */}
                <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md text-white px-2.5 py-0.5 rounded-lg text-[10px] font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{item.readTime}</span>
                </div>
              </div>

              {/* Title & Subtitle */}
              <div className="p-5">
                <h4
                  onClick={() => setSelectedArticle(item)}
                  className="text-sm sm:text-base font-black text-beauty-charcoal group-hover:text-beauty-primary transition-colors leading-snug line-clamp-2 cursor-pointer"
                >
                  {item.title}
                </h4>
                <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                  {item.subtitle}
                </p>
              </div>
            </div>

            {/* Date & Read More Button */}
            <div className="px-5 pb-5 pt-3 border-t border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-gray-400">
                <Calendar className="w-3.5 h-3.5 text-beauty-primary" />
                <span>{toPersianDigits(item.date)}</span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedArticle(item)}
                className="py-1.5 px-4 rounded-xl bg-beauty-primary/10 hover:bg-beauty-primary hover:text-white text-beauty-primary text-xs font-bold transition-all active:scale-95 flex items-center gap-1"
              >
                <span>مطالعه کامل</span>
                <ArrowLeft className="w-3 h-3" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Modal: Single Article Full View */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-200 relative">
            {/* Header Image */}
            <div className="relative h-64 sm:h-72 bg-beauty-background overflow-hidden">
              <img
                src={selectedArticle.image}
                alt={selectedArticle.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-gray-700 flex items-center justify-center shadow-lg transition-transform active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Badge & Info Overlay */}
              <div className="absolute bottom-4 right-4 left-4 text-white">
                <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-black border shadow mb-2 backdrop-blur-md ${selectedArticle.badgeClass}`}>
                  {selectedArticle.category}
                </span>
                <h3 className="text-lg sm:text-xl font-black text-white leading-snug drop-shadow-sm">
                  {selectedArticle.title}
                </h3>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 sm:p-8">
              {/* Meta information */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-100 text-xs text-gray-400 mb-6">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-beauty-primary" />
                    <span>{toPersianDigits(selectedArticle.date)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-beauty-primary" />
                    <span>زمان مطالعه: {selectedArticle.readTime}</span>
                  </div>
                </div>
                <span className="font-semibold text-gray-500">نویسنده: {selectedArticle.author}</span>
              </div>

              {/* Subtitle callout */}
              <div className="p-4 rounded-2xl bg-pink-50/70 border border-pink-100 text-beauty-charcoal text-xs sm:text-sm font-semibold leading-relaxed mb-6">
                💡 {selectedArticle.subtitle}
              </div>

              {/* Article Paragraphs */}
              <div className="space-y-4 text-xs sm:text-sm text-gray-600 leading-relaxed text-justify">
                {selectedArticle.content.map((paragraph, idx) => (
                  <p key={idx} className="leading-7">
                    {paragraph}
                  </p>
                ))}
              </div>

              {/* Tags */}
              {selectedArticle.tags && (
                <div className="mt-8 pt-6 border-t border-gray-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-bold text-gray-500">برچسب‌ها:</span>
                    {selectedArticle.tags.map((tag, i) => (
                      <span
                        key={i}
                        className="text-[11px] px-3 py-1 rounded-full bg-gray-100 hover:bg-beauty-primary/10 hover:text-beauty-primary text-gray-600 font-medium transition-colors"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer action */}
              <div className="mt-8 pt-4 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  className="px-6 py-2.5 rounded-xl bg-beauty-primary hover:bg-beauty-primary-hover text-white text-xs font-bold transition-all shadow-glow-primary active:scale-95"
                >
                  بستن مقاله
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: All Articles Directory */}
      {showAllModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-beauty-primary/10 text-beauty-primary flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-beauty-charcoal">
                    تمامی اخبار، اطلاعیه‌ها و مقالات آیلار شاپ
                  </h3>
                  <p className="text-xs text-gray-400">
                    آرشیو کامل مطالب آموزشی، راهنماهای خرید و آخرین اخبار فروشگاه
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-4 bg-gray-50 border-b border-gray-100">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو در عنوان یا متن مقالات..."
                  className="w-full pr-10 pl-4 py-2.5 bg-white rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-beauty-primary"
                />
              </div>
            </div>

            {/* Articles List */}
            <div className="p-6 overflow-y-auto divide-y divide-gray-100 space-y-4">
              {searchFilteredArticles.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs">
                  مقاله‌ای با عبارت جستجوی شما یافت نشد.
                </div>
              ) : (
                searchFilteredArticles.map((article) => (
                  <div
                    key={article.id}
                    onClick={() => {
                      setShowAllModal(false);
                      setSelectedArticle(article);
                    }}
                    className="pt-4 first:pt-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-3 rounded-2xl hover:bg-gray-50 cursor-pointer transition-colors group"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={article.image}
                        alt={article.title}
                        className="w-20 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${article.badgeClass}`}>
                            {article.category}
                          </span>
                          <span className="text-[11px] text-gray-400 font-sans">
                            {toPersianDigits(article.date)}
                          </span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-black text-beauty-charcoal group-hover:text-beauty-primary transition-colors">
                          {article.title}
                        </h4>
                        <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5">
                          {article.subtitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="px-4 py-1.5 rounded-xl bg-beauty-primary/10 text-beauty-primary text-xs font-bold shrink-0 self-end sm:self-center"
                    >
                      مشاهده
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
