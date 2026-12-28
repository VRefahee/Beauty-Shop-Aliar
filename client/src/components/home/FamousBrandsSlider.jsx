import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import 'swiper/css';

// Mapping of verified brand logos in the public directory
const BRAND_LOGO_MAP = {
  mac: '/uploads/brands/mac.svg',
  nivea: '/uploads/brands/nivea.svg',
  bioaqua: '/uploads/brands/bioaqua.svg',
  doucce: '/uploads/brands/doucce.svg',
  essence: '/uploads/brands/essence.svg',
  flormar: '/uploads/brands/flormar.svg',
  'estee-lauder': '/uploads/brands/estee-lauder.svg',
  morley: '/uploads/brands/morley.svg',
  vaseline: '/uploads/brands/vaseline.svg',
  'earth-skin': '/uploads/brands/earth-skin.svg',
  violet: '/uploads/brands/violet.svg',
  dragon: '/uploads/brands/dragon.svg',
  nars: '/uploads/brands/nars.svg',
  benefit: '/uploads/brands/benefit.svg',
};

// Default high-profile beauty brands
const DEFAULT_POPULAR_BRANDS = [
  { _id: 'b-mac', nameFa: 'مک', nameEn: 'MAC', slug: 'mac', logo: '/uploads/brands/mac.svg' },
  { _id: 'b-nivea', nameFa: 'نیوا', nameEn: 'NIVEA', slug: 'nivea', logo: '/uploads/brands/nivea.svg' },
  { _id: 'b-bioaqua', nameFa: 'بایوآکوا', nameEn: 'BIOAQUA', slug: 'bioaqua', logo: '/uploads/brands/bioaqua.svg' },
  { _id: 'b-doucce', nameFa: 'دو سه', nameEn: 'Doucce', slug: 'doucce', logo: '/uploads/brands/doucce.svg' },
  { _id: 'b-essence', nameFa: 'اسنس', nameEn: 'Essence', slug: 'essence', logo: '/uploads/brands/essence.svg' },
  { _id: 'b-flormar', nameFa: 'فلورمار', nameEn: 'Flormar', slug: 'flormar', logo: '/uploads/brands/flormar.svg' },
  { _id: 'b-estee', nameFa: 'استی لادر', nameEn: 'Estee Lauder', slug: 'estee-lauder', logo: '/uploads/brands/estee-lauder.svg' },
  { _id: 'b-morley', nameFa: 'مورلی', nameEn: 'Morley', slug: 'morley', logo: '/uploads/brands/morley.svg' },
  { _id: 'b-vaseline', nameFa: 'وازلین', nameEn: 'Vaseline', slug: 'vaseline', logo: '/uploads/brands/vaseline.svg' },
  { _id: 'b-earth', nameFa: 'آرت اسکین', nameEn: 'Earth Skin', slug: 'earth-skin', logo: '/uploads/brands/earth-skin.svg' },
];

// Helper to determine the best logo for any brand
function resolveBrandLogo(brand) {
  if (brand.logo && brand.logo.trim() && !brand.logo.includes('ca1-300x300')) {
    return brand.logo;
  }
  const slug = (brand.slug || '').toLowerCase().trim();
  const name = `${brand.nameFa || ''} ${brand.nameEn || ''}`.toLowerCase();

  for (const [key, path] of Object.entries(BRAND_LOGO_MAP)) {
    if (slug.includes(key) || name.includes(key)) {
      return path;
    }
  }

  if (name.includes('مک') || slug === 'mac') return '/uploads/brands/mac.svg';
  if (name.includes('نیوا') || slug === 'nivea') return '/uploads/brands/nivea.svg';
  if (name.includes('بایو') || slug.includes('bioaqua')) return '/uploads/brands/bioaqua.svg';
  if (name.includes('دو سه') || slug.includes('doucce')) return '/uploads/brands/doucce.svg';
  if (name.includes('اسنس') || slug.includes('essence')) return '/uploads/brands/essence.svg';
  if (name.includes('فلورمار') || slug.includes('flormar')) return '/uploads/brands/flormar.svg';
  if (name.includes('استی') || slug.includes('estee')) return '/uploads/brands/estee-lauder.svg';
  if (name.includes('مورلی') || slug.includes('morley')) return '/uploads/brands/morley.svg';
  if (name.includes('وازلین') || slug.includes('vaseline')) return '/uploads/brands/vaseline.svg';
  if (name.includes('ارت') || name.includes('آرت') || slug.includes('earth')) return '/uploads/brands/earth-skin.svg';
  if (name.includes('ویولت') || slug.includes('violet')) return '/uploads/brands/violet.svg';
  if (name.includes('دراگون') || slug.includes('dragon')) return '/uploads/brands/dragon.svg';

  return null;
}

// Helper to extract clean Persian and English names
function formatBrandNames(brand) {
  let nameFa = brand.nameFa || '';
  let nameEn = brand.nameEn || '';

  // Extract from format: "نام فارسی (English Name)"
  const m = nameFa.match(/^([^(]+)(?:\(([^)]+)\))?/);
  if (m) {
    nameFa = m[1].trim();
    if (!nameEn && m[2]) {
      nameEn = m[2].trim();
    }
  }

  return { nameFa, nameEn };
}

// Brand Monogram Badge Component for unbranded fallbacks
function BrandBadge({ brand, cleanFa, cleanEn }) {
  const [imgError, setImgError] = useState(false);
  const logoUrl = resolveBrandLogo(brand);

  if (logoUrl && !imgError) {
    return (
      <img
        src={logoUrl}
        alt={cleanFa}
        className="w-full h-full object-contain rounded-full group-hover:scale-110 transition-transform duration-300"
        onError={() => setImgError(true)}
      />
    );
  }

  // Graceful stylized monogram
  const initials = cleanEn
    ? cleanEn.slice(0, 2).toUpperCase()
    : cleanFa.slice(0, 2);

  return (
    <div className="w-full h-full rounded-full bg-gradient-to-br from-pink-50 to-rose-100 border border-pink-200/80 flex items-center justify-center text-[#EA3788] font-black text-xs group-hover:scale-110 transition-transform duration-300">
      <span>{initials}</span>
    </div>
  );
}

export default function FamousBrandsSlider({ brands = [] }) {
  const swiperRef = useRef(null);

  // 1. Filter out generic or invalid entries
  const validBrands = (brands || []).filter((b) => {
    if (!b || !b.nameFa) return false;
    const name = b.nameFa.toLowerCase();
    if (name.includes('متفرقه')) return false;
    if (name.includes('ماسکرا') || name.includes('mascara')) return false;
    if (name.includes('کویدن') || name.includes('covidien')) return false;
    return true;
  });

  // 2. Curate distinct popular brands, limiting to top 10 items
  const brandList = validBrands.length >= 4 ? validBrands : DEFAULT_POPULAR_BRANDS;

  // Deduplicate by slug or canonical name
  const seenSlugs = new Set();
  const curatedBrands = [];
  for (const b of brandList) {
    const slugKey = (b.slug || b.nameFa || '').toLowerCase().trim();
    if (!seenSlugs.has(slugKey)) {
      seenSlugs.add(slugKey);
      curatedBrands.push(b);
    }
    if (curatedBrands.length >= 10) break; // Limit to maximum 10 popular brands
  }

  const displayBrands = curatedBrands.length > 0 ? curatedBrands : DEFAULT_POPULAR_BRANDS;

  return (
    <section className="bg-white rounded-3xl p-5 sm:p-7 border border-beauty-border-dim/40 shadow-card mb-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-pink-100 text-[#EA3788] flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-beauty-charcoal">
              محبوب‌ترین برندهای زیبایی
            </h3>
            <span className="text-[11px] text-gray-400 block sm:hidden">نمایندگی رسمی و اصالت ۱۰۰٪</span>
          </div>
          <span className="text-xs text-beauty-gray hidden sm:inline mr-2 pr-2 border-r border-gray-200">
            نمایندگی رسمی و اصالت ۱۰۰٪
          </span>
        </div>

        {/* Controls & View All Link */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/shop"
            className="text-xs font-bold text-[#EA3788] hover:text-[#d62677] flex items-center gap-1 transition-colors px-2 py-1 rounded-lg hover:bg-pink-50"
          >
            <span>مشاهده همه</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>

          {/* Slider Prev / Next Controls */}
          <div className="hidden sm:flex items-center gap-1.5 mr-1 border-r border-gray-100 pr-2">
            <button
              type="button"
              onClick={() => swiperRef.current?.slidePrev()}
              aria-label="برند قبلی"
              className="w-7 h-7 rounded-lg bg-gray-50 hover:bg-pink-50 hover:text-[#EA3788] text-gray-500 border border-gray-200/80 flex items-center justify-center transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => swiperRef.current?.slideNext()}
              aria-label="برند بعدی"
              className="w-7 h-7 rounded-lg bg-gray-50 hover:bg-pink-50 hover:text-[#EA3788] text-gray-500 border border-gray-200/80 flex items-center justify-center transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Swiper Slider: 1 Clean Responsive Row */}
      <div className="relative">
        <Swiper
          onBeforeInit={(swiper) => {
            swiperRef.current = swiper;
          }}
          modules={[Autoplay]}
          slidesPerView={3.2}
          spaceBetween={10}
          autoplay={{
            delay: 4000,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          breakpoints={{
            480: { slidesPerView: 4.2, spaceBetween: 12 },
            640: { slidesPerView: 5.2, spaceBetween: 14 },
            768: { slidesPerView: 6.2, spaceBetween: 16 },
            1024: { slidesPerView: 8, spaceBetween: 16 },
          }}
          className="famous-brands-swiper !py-1"
        >
          {displayBrands.map((brand) => {
            const { nameFa, nameEn } = formatBrandNames(brand);
            const brandKey = brand._id || brand.slug || nameFa;

            return (
              <SwiperSlide key={brandKey}>
                <Link
                  to={`/shop?brand=${encodeURIComponent(brand.slug || nameFa)}`}
                  className="group flex flex-col items-center justify-center p-3 rounded-2xl bg-beauty-bg/50 hover:bg-pink-50/70 border border-transparent hover:border-pink-200 transition-all duration-300 h-full"
                >
                  <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full overflow-hidden mb-2 bg-white shadow-xs p-1 flex items-center justify-center border border-gray-100 group-hover:border-pink-200 transition-colors">
                    <BrandBadge brand={brand} cleanFa={nameFa} cleanEn={nameEn} />
                  </div>

                  <span className="text-xs font-bold text-beauty-charcoal group-hover:text-beauty-primary transition-colors text-center line-clamp-1 max-w-[95%]">
                    {nameFa}
                  </span>

                  {nameEn ? (
                    <span
                      className="font-satoshi text-[10px] text-gray-400 group-hover:text-gray-500 transition-colors text-center mt-0.5 line-clamp-1 max-w-[95%]"
                      dir="ltr"
                    >
                      {nameEn}
                    </span>
                  ) : (
                    <span className="text-[10px] text-transparent select-none mt-0.5">·</span>
                  )}
                </Link>
              </SwiperSlide>
            );
          })}
        </Swiper>
      </div>
    </section>
  );
}
