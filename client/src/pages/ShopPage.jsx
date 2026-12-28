import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/common/ProductCard';
import SEO from '../components/common/SEO';
import { getProducts, getCategories, getBrands } from '../services/api';
import {
  Filter,
  SlidersHorizontal,
  ArrowUpDown,
  Loader2,
  X,
  Check,
  Search,
  Flame,
  RotateCcw,
  Sparkles,
  Grid,
  Award,
  ChevronDown,
} from 'lucide-react';
import { toPersianDigits, formatNumber } from '../utils/formatters';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  // Filters from URL
  const selectedCategory = searchParams.get('category') || '';
  const selectedBrand = searchParams.get('brand') || '';
  const searchQuery = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const onlyOffers = searchParams.get('offers') === 'true';
  const inStockOnly = searchParams.get('inStock') === 'true';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  // Local UI states
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const [localMinPrice, setLocalMinPrice] = useState(minPrice);
  const [localMaxPrice, setLocalMaxPrice] = useState(maxPrice);

  // Synchronize local price fields when URL parameters change
  useEffect(() => {
    setLocalMinPrice(minPrice);
  }, [minPrice]);

  useEffect(() => {
    setLocalMaxPrice(maxPrice);
  }, [maxPrice]);

  // Load Categories & Brands
  useEffect(() => {
    Promise.all([getCategories(), getBrands()]).then(([cats, brs]) => {
      if (cats?.success) setCategories(cats.categories || []);
      if (brs?.success) setBrands(brs.brands || []);
    });
  }, []);

  // Fetch Products based on searchParams
  useEffect(() => {
    async function fetchFiltered() {
      setLoading(true);
      try {
        const params = {
          category: selectedCategory || undefined,
          brand: selectedBrand || undefined,
          search: searchQuery || undefined,
          sort,
          inStock: inStockOnly ? 'true' : undefined,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          isAmazingOffer: onlyOffers ? 'true' : undefined,
          page: searchParams.get('page') || 1,
          limit: 12,
        };

        const res = await getProducts(params);
        if (res.success) {
          setProducts(res.products || []);
          setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
        }
      } catch (err) {
        console.error('Error fetching filtered products:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchFiltered();
  }, [searchParams, selectedCategory, selectedBrand, searchQuery, sort, inStockOnly, onlyOffers, minPrice, maxPrice]);

  // Filter helper functions
  const updateFilter = (key, value) => {
    const current = new URLSearchParams(searchParams);
    if (value !== undefined && value !== null && value !== '' && value !== false) {
      current.set(key, String(value));
    } else {
      current.delete(key);
    }
    if (key !== 'page') {
      current.delete('page');
    }
    setSearchParams(current);
    if (key === 'page') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const updateMultipleFilters = (updates) => {
    const current = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== false) {
        current.set(key, String(value));
      } else {
        current.delete(key);
      }
    });
    current.delete('page');
    setSearchParams(current);
  };

  const isBrandActive = (b) => {
    if (!b || !selectedBrand) return false;
    const s = String(selectedBrand).toLowerCase().trim();
    return (
      (b.slug && b.slug.toLowerCase().trim() === s) ||
      (b.nameFa && b.nameFa.toLowerCase().trim() === s) ||
      (b.nameEn && b.nameEn.toLowerCase().trim() === s)
    );
  };

  const toggleBrand = (brand) => {
    const slug = typeof brand === 'object' ? brand.slug : brand;
    const obj = typeof brand === 'object' ? brand : brands.find((b) => b.slug === slug || b.nameFa === slug);
    if (isBrandActive(obj) || selectedBrand === slug) {
      updateFilter('brand', '');
    } else {
      updateFilter('brand', slug);
    }
  };

  const clearAllFilters = () => {
    setSearchParams({});
    setLocalMinPrice('');
    setLocalMaxPrice('');
    setBrandSearch('');
  };

  const handleApplyPrice = (e) => {
    if (e) e.preventDefault();
    updateMultipleFilters({
      minPrice: localMinPrice || undefined,
      maxPrice: localMaxPrice || undefined,
    });
  };

  const handlePresetPrice = (min, max) => {
    setLocalMinPrice(min ? String(min) : '');
    setLocalMaxPrice(max ? String(max) : '');
    updateMultipleFilters({
      minPrice: min ? String(min) : undefined,
      maxPrice: max ? String(max) : undefined,
    });
  };

  // Active filters count calculation
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCategory) count++;
    if (selectedBrand) count++;
    if (inStockOnly) count++;
    if (onlyOffers) count++;
    if (minPrice || maxPrice) count++;
    if (searchQuery) count++;
    return count;
  }, [selectedCategory, selectedBrand, inStockOnly, onlyOffers, minPrice, maxPrice, searchQuery]);

  // Brand search filtering
  const filteredBrands = useMemo(() => {
    if (!brandSearch.trim()) return brands;
    const term = brandSearch.trim().toLowerCase();
    return brands.filter(
      (b) =>
        (b.nameFa && b.nameFa.toLowerCase().includes(term)) ||
        (b.nameEn && b.nameEn.toLowerCase().includes(term)) ||
        (b.slug && b.slug.toLowerCase().includes(term))
    );
  }, [brands, brandSearch]);

  const currentCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const currentBrandObj = brands.find(
    (b) =>
      b.slug === selectedBrand ||
      b.nameFa === selectedBrand ||
      (b.nameEn && b.nameEn.toLowerCase() === selectedBrand.toLowerCase())
  );

  const sortOptions = [
    { value: 'newest', label: 'جدیدترین' },
    { value: 'bestseller', label: 'پرفروش‌ترین' },
    { value: 'cheapest', label: 'ارزان‌ترین' },
    { value: 'expensive', label: 'گران‌ترین' },
    { value: 'rating', label: 'محبوب‌ترین' },
  ];

  const dynamicTitle = useMemo(() => {
    if (searchQuery) return `جستجوی «${searchQuery}» | فروشگاه سلورا بیوتی`;
    if (selectedCategory && selectedBrand) {
      return `خرید محصولات ${currentCategoryObj?.nameFa || selectedCategory} برند ${currentBrandObj?.nameFa || selectedBrand} | سلورا بیوتی`;
    }
    if (selectedCategory) {
      return `خرید محصولات ${currentCategoryObj?.nameFa || selectedCategory} اصل | سلورا بیوتی`;
    }
    if (selectedBrand) {
      return `خرید محصولات برند ${currentBrandObj?.nameFa || selectedBrand} | سلورا بیوتی`;
    }
    if (onlyOffers) {
      return 'تخفیف‌ها و پیشنهادهای شگفت‌انگیز لوازم آرایشی | سلورا بیوتی';
    }
    return 'فروشگاه آنلاین لوازم آرایشی و بهداشتی اورجینال | سلورا بیوتی';
  }, [searchQuery, selectedCategory, selectedBrand, currentCategoryObj, currentBrandObj, onlyOffers]);

  const dynamicDescription = useMemo(() => {
    if (selectedCategory) {
      return `خرید آنلاین بهترین محصولات ${currentCategoryObj?.nameFa || selectedCategory} با ضمانت اصالت، قیمت مناسب و ارسال سریع از فروشگاه سلورا بیوتی.`;
    }
    if (selectedBrand) {
      return `مجموعه کامل محصولات اصل برند ${currentBrandObj?.nameFa || selectedBrand} در فروشگاه سلورا بیوتی با تضمین کیفیت و ارسال سریع.`;
    }
    return 'خرید آنلاین انواع لوازم آرایشی، مراقبت پوست و مو اورجینال از فروشگاه اینترنتی سلورا بیوتی با ضمانت اصالت کالا و ارسال سریع به سراسر کشور.';
  }, [selectedCategory, selectedBrand, currentCategoryObj, currentBrandObj]);

  const canonicalUrl = useMemo(() => {
    if (selectedCategory) return `https://selurabeauty.ir/shop?category=${encodeURIComponent(selectedCategory)}`;
    if (selectedBrand) return `https://selurabeauty.ir/shop?brand=${encodeURIComponent(selectedBrand)}`;
    return 'https://selurabeauty.ir/shop';
  }, [selectedCategory, selectedBrand]);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
      <SEO
        title={dynamicTitle}
        description={dynamicDescription}
        canonical={canonicalUrl}
        keywords={`خرید لوازم آرایشی, ${currentCategoryObj?.nameFa || ''}, ${currentBrandObj?.nameFa || ''}, سلورا بیوتی, فروشگاه آنلاین آرایشی`}
      />
      {/* Header Info & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-gray-100">
        <div>
          <h1 className="text-xl sm:text-3xl font-black text-beauty-charcoal flex items-center gap-2">
            <span>فروشگاه محصولات زیبایی</span>
            <span className="text-xs sm:text-sm font-normal text-beauty-gray bg-pink-50 text-beauty-primary px-2.5 py-0.5 rounded-full">
              {toPersianDigits(pagination.total || 0)} کالا
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-beauty-gray mt-1">
            {searchQuery
              ? `نتایج جستجو برای «${searchQuery}»`
              : selectedCategory && selectedBrand
              ? `دسته‌بندی: ${currentCategoryObj?.nameFa || selectedCategory} | برند: ${currentBrandObj?.nameFa || selectedBrand}`
              : selectedCategory
              ? `دسته‌بندی: ${currentCategoryObj?.nameFa || selectedCategory}`
              : selectedBrand
              ? `محصولات برند: ${currentBrandObj?.nameFa || selectedBrand}`
              : onlyOffers
              ? 'پیشنهادهای شگفت‌انگیز و تخفیف‌های ویژه'
              : 'نمایش تمامی محصولات اصل آرایشی، بهداشتی و مراقبتی پوست و مو'}
          </p>
        </div>

        {/* Filter Trigger Buttons & Sort Dropdown */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
          {/* Mobile All Filters Button */}
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden flex items-center gap-2 bg-white px-3 py-2 rounded-2xl border border-pink-200 text-xs font-bold text-gray-800 shadow-sm active:scale-95 transition-all"
          >
            <SlidersHorizontal className="w-4 h-4 text-beauty-primary" />
            <span>فیلترها</span>
            {activeFiltersCount > 0 && (
              <span className="bg-beauty-primary text-white text-[10px] font-black min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center shadow-xs">
                {toPersianDigits(activeFiltersCount)}
              </span>
            )}
          </button>

          {/* Quick Brand Filter Modal Button (Mobile & Desktop) */}
          <button
            type="button"
            onClick={() => setBrandModalOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl border text-xs font-bold transition-all ${
              selectedBrand
                ? 'bg-pink-50 border-beauty-primary text-beauty-primary shadow-xs ring-2 ring-beauty-primary/20'
                : 'bg-white border-gray-200 text-gray-700 hover:bg-pink-50/60 hover:border-pink-200'
            }`}
          >
            <Award className="w-4 h-4 text-beauty-primary shrink-0" />
            <span className="max-w-[110px] sm:max-w-none truncate">
              {selectedBrand ? `برند: ${currentBrandObj?.nameFa || selectedBrand}` : 'انتخاب برند'}
            </span>
            {selectedBrand ? (
              <span
                role="button"
                onClick={(e) => {
                  e.stopPropagation();
                  updateFilter('brand', '');
                }}
                className="w-4 h-4 rounded-full bg-beauty-primary text-white flex items-center justify-center hover:bg-red-500 mr-0.5 shrink-0 transition-colors"
                title="حذف فیلتر برند"
              >
                <X className="w-2.5 h-2.5" />
              </span>
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            )}
          </button>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-2xl border border-gray-200 text-xs font-medium shadow-sm flex-1 sm:flex-initial">
            <ArrowUpDown className="w-4 h-4 text-gray-400 shrink-0" />
            <select
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer font-bold text-beauty-charcoal text-xs w-full sm:w-auto"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 1. Horizontal Category Scrollable Bar */}
      <div className="mb-3 -mx-3 px-3 sm:mx-0 sm:px-0">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none scroll-smooth">
          {/* All Categories Chip */}
          <button
            type="button"
            onClick={() => {
              updateMultipleFilters({ category: undefined, offers: undefined });
            }}
            className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
              !selectedCategory && !onlyOffers
                ? 'bg-beauty-primary text-white shadow-md shadow-pink-500/25 ring-2 ring-beauty-primary/20'
                : 'bg-white text-gray-700 hover:bg-pink-50/60 border border-gray-200/80 hover:border-pink-300'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>همه محصولات</span>
          </button>

          {/* Amazing Offers Chip */}
          <button
            type="button"
            onClick={() => updateFilter('offers', onlyOffers ? '' : 'true')}
            className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
              onlyOffers
                ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-md shadow-red-500/25 ring-2 ring-red-300'
                : 'bg-white text-gray-700 hover:bg-red-50 border border-gray-200/80 hover:border-red-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span>تخفیف‌ها و شگفت‌انگیز</span>
          </button>

          {/* Dynamic Categories */}
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.slug;
            return (
              <button
                type="button"
                key={cat._id}
                onClick={() => updateFilter('category', isActive ? '' : cat.slug)}
                className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-beauty-primary text-white shadow-md shadow-pink-500/25 ring-2 ring-beauty-primary/20'
                    : 'bg-white text-gray-700 hover:bg-pink-50/60 border border-gray-200/80 hover:border-pink-300'
                }`}
              >
                <span>{cat.nameFa}</span>
                {cat.itemCount > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {toPersianDigits(cat.itemCount)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Horizontal Brands Quick Scroller */}
      {brands.length > 0 && (
        <div className="mb-6 -mx-3 px-3 sm:mx-0 sm:px-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none scroll-smooth">
            <span className="text-[11px] text-gray-400 font-bold shrink-0 ml-1 flex items-center gap-1">
              <Award className="w-3 h-3 text-beauty-primary" />
              برندها:
            </span>

            {/* All Brands Chip */}
            <button
              type="button"
              onClick={() => updateFilter('brand', '')}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-xl font-bold transition-all ${
                !selectedBrand
                  ? 'bg-gray-800 text-white shadow-xs'
                  : 'bg-white text-gray-600 border border-gray-200/70 hover:bg-gray-50'
              }`}
            >
              همه برندها
            </button>

            {/* Brand Chips */}
            {brands.slice(0, 12).map((b) => {
              const isSelected =
                selectedBrand === b.slug ||
                selectedBrand === b.nameFa ||
                (b.nameEn && selectedBrand.toLowerCase() === b.nameEn.toLowerCase());
              return (
                <button
                  type="button"
                  key={b._id}
                  onClick={() => toggleBrand(b.slug)}
                  className={`shrink-0 flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl font-bold transition-all ${
                    isSelected
                      ? 'bg-beauty-primary text-white shadow-sm shadow-pink-500/25 ring-2 ring-beauty-primary/20'
                      : 'bg-white text-gray-700 border border-gray-200/70 hover:bg-pink-50/60 hover:border-pink-200'
                  }`}
                >
                  <span>{b.nameFa}</span>
                  {b.productCount > 0 && (
                    <span
                      className={`text-[10px] px-1 py-0.2 rounded-md ${
                        isSelected ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-400 font-normal'
                      }`}
                    >
                      {toPersianDigits(b.productCount)}
                    </span>
                  )}
                </button>
              );
            })}

            {brands.length > 12 && (
              <button
                type="button"
                onClick={() => setBrandModalOpen(true)}
                className="shrink-0 text-xs px-3 py-1.5 rounded-xl font-bold text-beauty-primary bg-pink-50 border border-pink-200 hover:bg-pink-100 transition-colors"
              >
                + همه برندها ({toPersianDigits(brands.length)})
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. Active Filter Badges with 1-Tap Removal */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-6 p-3 bg-pink-50/50 rounded-2xl border border-pink-100">
          <span className="text-[11px] font-bold text-gray-500 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-beauty-primary" />
            فیلترهای فعال ({toPersianDigits(activeFiltersCount)}):
          </span>

          {selectedCategory && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-pink-200 text-xs font-medium text-gray-800 shadow-xs">
              <span>دسته‌بندی: {currentCategoryObj?.nameFa || selectedCategory}</span>
              <button
                type="button"
                onClick={() => updateFilter('category', '')}
                className="text-gray-400 hover:text-red-500 p-0.5"
                title="حذف فیلتر"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}

          {selectedBrand && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-pink-200 text-xs font-medium text-gray-800 shadow-xs">
              <span>برند: {currentBrandObj?.nameFa || selectedBrand}</span>
              <button
                type="button"
                onClick={() => updateFilter('brand', '')}
                className="text-gray-400 hover:text-red-500 p-0.5"
                title="حذف فیلتر برند"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}

          {inStockOnly && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-pink-200 text-xs font-medium text-gray-800 shadow-xs">
              <span>فقط کالاهای موجود</span>
              <button
                type="button"
                onClick={() => updateFilter('inStock', '')}
                className="text-gray-400 hover:text-red-500 p-0.5"
                title="حذف فیلتر"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}

          {onlyOffers && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-pink-200 text-xs font-medium text-gray-800 shadow-xs">
              <span>تخفیف‌دار و شگفت‌انگیز</span>
              <button
                type="button"
                onClick={() => updateFilter('offers', '')}
                className="text-gray-400 hover:text-red-500 p-0.5"
                title="حذف فیلتر"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}

          {(minPrice || maxPrice) && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-pink-200 text-xs font-medium text-gray-800 shadow-xs">
              <span>
                قیمت: {minPrice ? `از ${formatNumber(minPrice)}` : ''}{' '}
                {maxPrice ? `تا ${formatNumber(maxPrice)}` : ''} تومان
              </span>
              <button
                type="button"
                onClick={() => {
                  setLocalMinPrice('');
                  setLocalMaxPrice('');
                  updateMultipleFilters({ minPrice: undefined, maxPrice: undefined });
                }}
                className="text-gray-400 hover:text-red-500 p-0.5"
                title="حذف فیلتر قیمت"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}

          {searchQuery && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-pink-200 text-xs font-medium text-gray-800 shadow-xs">
              <span>جستجو: «{searchQuery}»</span>
              <button
                type="button"
                onClick={() => updateFilter('search', '')}
                className="text-gray-400 hover:text-red-500 p-0.5"
                title="حذف فیلتر جستجو"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={clearAllFilters}
            className="mr-auto text-[11px] font-bold text-[#EA3788] hover:text-pink-700 flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-pink-100 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>حذف همه فیلترها</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* 4. Desktop Sidebar Filters */}
        <aside className="hidden lg:block space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2 font-bold text-sm text-beauty-charcoal">
                <Filter className="w-4 h-4 text-beauty-primary" />
                <span>فیلترهای پیشرفته</span>
              </div>
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[11px] text-beauty-primary font-bold hover:underline"
                >
                  پاکسازی فیلترها
                </button>
              )}
            </div>

            {/* In-Stock Toggle */}
            <div className="flex items-center justify-between py-1">
              <div>
                <div className="text-xs font-bold text-beauty-charcoal">فقط کالاهای موجود</div>
                <div className="text-[10px] text-gray-400">عدم نمایش کالاهای ناموجود</div>
              </div>
              <button
                type="button"
                onClick={() => updateFilter('inStock', !inStockOnly)}
                className={`w-11 h-6 rounded-full transition-colors relative ${
                  inStockOnly ? 'bg-beauty-primary' : 'bg-gray-200'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                    inStockOnly ? 'right-6' : 'right-1'
                  }`}
                />
              </button>
            </div>

            {/* Special Offers Toggle */}
            <div className="flex items-center justify-between py-1 border-t border-gray-50 pt-3">
              <div>
                <div className="text-xs font-bold text-beauty-charcoal flex items-center gap-1">
                  <span>تخفیف‌دار و شگفت‌انگیز</span>
                  <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                </div>
                <div className="text-[10px] text-gray-400">فقط کالاهای دارای تخفیف</div>
              </div>
              <button
                type="button"
                onClick={() => updateFilter('offers', !onlyOffers)}
                className={`w-11 h-6 rounded-full transition-colors relative ${
                  onlyOffers ? 'bg-beauty-primary' : 'bg-gray-200'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                    onlyOffers ? 'right-6' : 'right-1'
                  }`}
                />
              </button>
            </div>

            {/* Price Range Filter */}
            <div className="border-t border-gray-100 pt-4">
              <h4 className="text-xs font-bold text-beauty-charcoal mb-3">محدوده قیمت (تومان):</h4>
              <form onSubmit={handleApplyPrice} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1">از قیمت:</label>
                    <input
                      type="number"
                      placeholder="حداقل"
                      value={localMinPrice}
                      onChange={(e) => setLocalMinPrice(e.target.value)}
                      className="w-full text-xs p-2 rounded-xl border border-gray-200 focus:outline-none focus:border-beauty-primary text-center font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1">تا قیمت:</label>
                    <input
                      type="number"
                      placeholder="حداکثر"
                      value={localMaxPrice}
                      onChange={(e) => setLocalMaxPrice(e.target.value)}
                      className="w-full text-xs p-2 rounded-xl border border-gray-200 focus:outline-none focus:border-beauty-primary text-center font-bold"
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePresetPrice(0, 200000)}
                    className="text-[10px] py-1 px-2 rounded-lg bg-gray-50 hover:bg-pink-50 text-gray-600 border border-gray-100 font-medium"
                  >
                    زیر ۲۰۰ هزار
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePresetPrice(200000, 500000)}
                    className="text-[10px] py-1 px-2 rounded-lg bg-gray-50 hover:bg-pink-50 text-gray-600 border border-gray-100 font-medium"
                  >
                    ۲۰۰ تا ۵۰۰ هزار
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePresetPrice(500000, 1000000)}
                    className="text-[10px] py-1 px-2 rounded-lg bg-gray-50 hover:bg-pink-50 text-gray-600 border border-gray-100 font-medium"
                  >
                    ۵۰۰ تا ۱ میلیون
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePresetPrice(1000000, '')}
                    className="text-[10px] py-1 px-2 rounded-lg bg-gray-50 hover:bg-pink-50 text-gray-600 border border-gray-100 font-medium"
                  >
                    بالای ۱ میلیون
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-pink-50 hover:bg-beauty-primary hover:text-white text-beauty-primary rounded-xl text-xs font-bold transition-all border border-pink-200"
                >
                  اعمال فیلتر قیمت
                </button>
              </form>
            </div>

            {/* Categories */}
            <div className="border-t border-gray-100 pt-4">
              <h4 className="text-xs font-bold text-beauty-charcoal mb-3">دسته‌بندی‌ها:</h4>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
                <button
                  type="button"
                  onClick={() => updateFilter('category', '')}
                  className={`w-full text-right text-xs py-2 px-3 rounded-xl transition-colors ${
                    !selectedCategory ? 'bg-pink-50 text-beauty-primary font-bold' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  همه دسته‌ها
                </button>
                {categories.map((cat) => (
                  <button
                    type="button"
                    key={cat._id}
                    onClick={() => updateFilter('category', cat.slug)}
                    className={`w-full text-right text-xs py-2 px-3 rounded-xl transition-colors flex items-center justify-between ${
                      selectedCategory === cat.slug
                        ? 'bg-pink-50 text-beauty-primary font-bold'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <span>{cat.nameFa}</span>
                    <span className="text-[10px] text-gray-400">({toPersianDigits(cat.itemCount || 0)})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Brand Filter with Instant Search & Live Counts */}
            <div className="border-t border-gray-100 pt-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-beauty-charcoal flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-beauty-primary" />
                  <span>برند کالا:</span>
                </h4>
                {selectedBrand && (
                  <button
                    type="button"
                    onClick={() => updateFilter('brand', '')}
                    className="text-[10px] text-beauty-primary font-medium hover:underline"
                  >
                    حذف برند
                  </button>
                )}
              </div>

              {/* Active Brand Indicator */}
              {selectedBrand && (
                <div className="mb-2 p-2 bg-pink-50/70 border border-pink-200 rounded-xl flex items-center justify-between text-xs font-bold text-beauty-primary">
                  <span className="truncate">انتخاب: {currentBrandObj?.nameFa || selectedBrand}</span>
                  <button
                    type="button"
                    onClick={() => updateFilter('brand', '')}
                    className="text-gray-400 hover:text-red-500 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Brand Search Input */}
              <div className="relative mb-2">
                <input
                  type="text"
                  placeholder="جستجوی نام برند..."
                  value={brandSearch}
                  onChange={(e) => setBrandSearch(e.target.value)}
                  className="w-full text-xs py-1.5 pr-8 pl-6 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-beauty-primary"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-2.5" />
                {brandSearch && (
                  <button
                    type="button"
                    onClick={() => setBrandSearch('')}
                    className="absolute left-2 top-2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-1 max-h-52 overflow-y-auto pr-1 scrollbar-thin">
                <button
                  type="button"
                  onClick={() => updateFilter('brand', '')}
                  className={`w-full text-right text-xs py-1.5 px-2.5 rounded-xl transition-colors flex items-center justify-between ${
                    !selectedBrand ? 'bg-pink-50 text-beauty-primary font-bold' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <span>همه برندها</span>
                  {!selectedBrand && <Check className="w-3.5 h-3.5 text-beauty-primary" />}
                </button>
                {filteredBrands.map((b) => {
                  const isSelected =
                    selectedBrand === b.slug ||
                    selectedBrand === b.nameFa ||
                    (b.nameEn && selectedBrand.toLowerCase() === b.nameEn.toLowerCase());
                  return (
                    <button
                      type="button"
                      key={b._id}
                      onClick={() => toggleBrand(b.slug)}
                      className={`w-full text-right text-xs py-1.5 px-2.5 rounded-xl transition-colors flex items-center justify-between ${
                        isSelected
                          ? 'bg-pink-50 text-beauty-primary font-bold'
                          : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <span className="truncate">{b.nameFa} {b.nameEn ? `(${b.nameEn})` : ''}</span>
                      <div className="flex items-center gap-1.5 shrink-0 mr-1">
                        {b.productCount > 0 && (
                          <span className={`text-[10px] ${isSelected ? 'text-beauty-primary' : 'text-gray-400'}`}>
                            ({toPersianDigits(b.productCount)})
                          </span>
                        )}
                        {isSelected && <Check className="w-3.5 h-3.5 text-beauty-primary" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Product Grid Area */}
        <main className="lg:col-span-3">
          {loading ? (
            <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-beauty-primary animate-spin" />
              <span className="text-xs text-beauty-gray">در حال فیلتر و بارگذاری محصولات...</span>
            </div>
          ) : products.length > 0 ? (
            <div>
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  {/* Previous Button */}
                  {Number(searchParams.get('page') || 1) > 1 && (
                    <button
                      type="button"
                      onClick={() => updateFilter('page', Number(searchParams.get('page') || 1) - 1)}
                      className="px-3.5 h-10 rounded-2xl text-xs font-bold bg-white text-beauty-charcoal hover:bg-gray-100 border border-gray-200 transition-all shadow-xs"
                    >
                      قبلی
                    </button>
                  )}

                  {[...Array(pagination.pages)].map((_, i) => {
                    const pageNum = i + 1;
                    const isActive = (searchParams.get('page') || 1) == pageNum;
                    return (
                      <button
                        type="button"
                        key={pageNum}
                        onClick={() => updateFilter('page', pageNum)}
                        className={`w-10 h-10 rounded-2xl text-xs font-bold transition-all ${
                          isActive
                            ? 'bg-beauty-primary text-white shadow-glow-primary scale-105'
                            : 'bg-white text-beauty-charcoal hover:bg-gray-100 border border-gray-200 shadow-xs'
                        }`}
                      >
                        {toPersianDigits(pageNum)}
                      </button>
                    );
                  })}

                  {/* Next Button */}
                  {Number(searchParams.get('page') || 1) < pagination.pages && (
                    <button
                      type="button"
                      onClick={() => updateFilter('page', Number(searchParams.get('page') || 1) + 1)}
                      className="px-3.5 h-10 rounded-2xl text-xs font-bold bg-white text-beauty-charcoal hover:bg-gray-100 border border-gray-200 transition-all shadow-xs"
                    >
                      بعدی
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-10 text-center border border-gray-100 shadow-sm">
              <p className="text-sm font-bold text-beauty-charcoal mb-2">
                هیچ محصولی با فیلترهای انتخابی یافت نشد.
              </p>
              <p className="text-xs text-gray-400 mb-6">
                لطفاً فیلتر برند، دسته‌بندی یا محدوده قیمت انتخابی را تغییر داده و مجدداً امتحان کنید.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="bg-beauty-primary text-white text-xs font-bold px-6 py-2.5 rounded-2xl shadow-glow-primary"
              >
                مشاهده همه محصولات
              </button>
            </div>
          )}
        </main>
      </div>

      {/* 5. Dedicated Brand Selection Modal / Bottom Sheet */}
      {brandModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in"
            onClick={() => setBrandModalOpen(false)}
          />

          {/* Modal Container */}
          <div className="relative w-full sm:max-w-md bg-white rounded-t-[32px] sm:rounded-3xl shadow-2xl z-10 max-h-[85vh] flex flex-col animate-in slide-in-from-bottom duration-300">
            {/* Top Handle for mobile */}
            <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mt-3 sm:hidden" />

            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-pink-100 text-beauty-primary flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-beauty-charcoal">انتخاب برند کالا</h3>
                  <span className="text-[10px] text-gray-400">
                    {toPersianDigits(brands.length)} برند در فروشگاه موجود است
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {selectedBrand && (
                  <button
                    type="button"
                    onClick={() => {
                      updateFilter('brand', '');
                      setBrandModalOpen(false);
                    }}
                    className="text-[11px] text-red-500 font-bold px-2 py-1 rounded-lg hover:bg-red-50"
                  >
                    حذف فیلتر
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBrandModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div className="p-3 border-b border-gray-100 bg-gray-50/60">
              <div className="relative">
                <input
                  type="text"
                  placeholder="جستجوی نام برند (فارسی یا انگلیسی)..."
                  value={brandSearch}
                  onChange={(e) => setBrandSearch(e.target.value)}
                  className="w-full text-xs py-2.5 pr-8 pl-7 rounded-xl bg-white border border-gray-200 focus:outline-none focus:border-beauty-primary shadow-xs font-medium"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-3" />
                {brandSearch && (
                  <button
                    type="button"
                    onClick={() => setBrandSearch('')}
                    className="absolute left-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Brands List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 max-h-[50vh]">
              {/* All Brands Option */}
              <button
                type="button"
                onClick={() => {
                  updateFilter('brand', '');
                  setBrandModalOpen(false);
                }}
                className={`w-full text-right p-3 rounded-2xl transition-all flex items-center justify-between ${
                  !selectedBrand
                    ? 'bg-pink-50 border border-pink-200 text-beauty-primary font-bold shadow-xs'
                    : 'bg-white hover:bg-gray-50 border border-gray-100 text-gray-700'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center text-xs font-bold">
                    همه
                  </div>
                  <div>
                    <div className="text-xs font-bold">همه برندها</div>
                    <div className="text-[10px] text-gray-400">نمایش محصولات تمام برندها</div>
                  </div>
                </div>
                {!selectedBrand && <Check className="w-4 h-4 text-beauty-primary" />}
              </button>

              {filteredBrands.map((b) => {
                const isSelected =
                  selectedBrand === b.slug ||
                  selectedBrand === b.nameFa ||
                  (b.nameEn && selectedBrand.toLowerCase() === b.nameEn.toLowerCase());
                return (
                  <button
                    type="button"
                    key={b._id}
                    onClick={() => {
                      toggleBrand(b.slug);
                      setBrandModalOpen(false);
                    }}
                    className={`w-full text-right p-2.5 rounded-2xl transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-pink-50 border border-pink-200 text-beauty-primary font-bold shadow-xs'
                        : 'bg-white hover:bg-pink-50/40 border border-gray-100 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {b.logo ? (
                        <img
                          src={b.logo}
                          alt={b.nameFa}
                          className="w-8 h-8 rounded-xl object-contain bg-white border border-gray-100 p-0.5"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-xl bg-pink-100 text-beauty-primary font-black text-xs flex items-center justify-center shrink-0">
                          {b.nameFa ? b.nameFa.charAt(0) : 'B'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{b.nameFa}</div>
                        {b.nameEn && <div className="text-[10px] text-gray-400 truncate">{b.nameEn}</div>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {b.productCount > 0 && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full ${
                            isSelected ? 'bg-beauty-primary text-white' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {toPersianDigits(b.productCount)} کالا
                        </span>
                      )}
                      {isSelected && <Check className="w-4 h-4 text-beauty-primary" />}
                    </div>
                  </button>
                );
              })}

              {filteredBrands.length === 0 && (
                <div className="py-8 text-center text-xs text-gray-400">
                  برندی با عبارت «{brandSearch}» یافت نشد.
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-gray-100 bg-gray-50/50 flex gap-2">
              <button
                type="button"
                onClick={() => setBrandModalOpen(false)}
                className="w-full py-2.5 bg-beauty-primary text-white text-xs font-bold rounded-xl shadow-glow-primary"
              >
                تأیید و مشاهده نتایج
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Complete Mobile Filters Drawer (Modal Slide-over) */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in"
            onClick={() => setMobileFilterOpen(false)}
          />

          {/* Drawer Content */}
          <div className="relative w-full max-w-sm bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-300">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50/80">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-pink-100 text-beauty-primary flex items-center justify-center">
                  <Filter className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-beauty-charcoal">فیلتر و مرتب‌سازی</h3>
                  <span className="text-[10px] text-gray-400">
                    {activeFiltersCount > 0 ? `${toPersianDigits(activeFiltersCount)} فیلتر فعال` : 'انتخاب فیلترهای دلخواه'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-[11px] text-beauty-primary font-bold px-2 py-1 rounded-lg hover:bg-pink-100"
                  >
                    پاکسازی
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-100"
                  aria-label="بستن"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Drawer Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* مرتب‌سازی سریع در موبایل */}
              <div>
                <h4 className="text-xs font-bold text-beauty-charcoal mb-2.5 flex items-center gap-1.5">
                  <ArrowUpDown className="w-3.5 h-3.5 text-beauty-primary" />
                  <span>مرتب‌سازی نتایج:</span>
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {sortOptions.map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => updateFilter('sort', opt.value)}
                      className={`text-xs py-2 px-2.5 rounded-xl border font-bold transition-all text-center ${
                        sort === opt.value
                          ? 'bg-beauty-primary text-white border-beauty-primary shadow-xs'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* سوییچ‌های وضعیت کالا */}
              <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                {/* موجودی */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-beauty-charcoal">فقط کالاهای موجود</span>
                  <button
                    type="button"
                    onClick={() => updateFilter('inStock', !inStockOnly)}
                    className={`w-11 h-6 rounded-full transition-colors relative ${
                      inStockOnly ? 'bg-beauty-primary' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                        inStockOnly ? 'right-6' : 'right-1'
                      }`}
                    />
                  </button>
                </div>

                {/* شگفت‌انگیزها */}
                <div className="flex items-center justify-between border-t border-gray-200/60 pt-3">
                  <span className="text-xs font-bold text-beauty-charcoal flex items-center gap-1">
                    <span>فقط تخفیف‌دار و شگفت‌انگیز</span>
                    <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  </span>
                  <button
                    type="button"
                    onClick={() => updateFilter('offers', !onlyOffers)}
                    className={`w-11 h-6 rounded-full transition-colors relative ${
                      onlyOffers ? 'bg-beauty-primary' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                        onlyOffers ? 'right-6' : 'right-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* محدوده قیمت در موبایل */}
              <div>
                <h4 className="text-xs font-bold text-beauty-charcoal mb-2">محدوده قیمت (تومان):</h4>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1">از قیمت:</label>
                    <input
                      type="number"
                      placeholder="حداقل"
                      value={localMinPrice}
                      onChange={(e) => setLocalMinPrice(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-beauty-primary text-center font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1">تا قیمت:</label>
                    <input
                      type="number"
                      placeholder="حداکثر"
                      value={localMaxPrice}
                      onChange={(e) => setLocalMaxPrice(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-beauty-primary text-center font-bold"
                    />
                  </div>
                </div>

                {/* پیش‌فرض‌های سریع قیمت */}
                <div className="grid grid-cols-2 gap-1.5 mb-2.5">
                  <button
                    type="button"
                    onClick={() => handlePresetPrice(0, 200000)}
                    className="text-[10px] py-1.5 px-2 rounded-xl bg-gray-100 hover:bg-pink-50 text-gray-700 font-medium"
                  >
                    زیر ۲۰۰ هزار
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePresetPrice(200000, 500000)}
                    className="text-[10px] py-1.5 px-2 rounded-xl bg-gray-100 hover:bg-pink-50 text-gray-700 font-medium"
                  >
                    ۲۰۰ تا ۵۰۰ هزار
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePresetPrice(500000, 1000000)}
                    className="text-[10px] py-1.5 px-2 rounded-xl bg-gray-100 hover:bg-pink-50 text-gray-700 font-medium"
                  >
                    ۵۰۰ تا ۱ میلیون
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePresetPrice(1000000, '')}
                    className="text-[10px] py-1.5 px-2 rounded-xl bg-gray-100 hover:bg-pink-50 text-gray-700 font-medium"
                  >
                    بالای ۱ میلیون
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleApplyPrice}
                  className="w-full py-2 bg-pink-50 hover:bg-beauty-primary hover:text-white text-beauty-primary rounded-xl text-xs font-bold transition-all border border-pink-200"
                >
                  ثبت فیلتر قیمت
                </button>
              </div>

              {/* دسته‌بندی‌ها */}
              <div>
                <h4 className="text-xs font-bold text-beauty-charcoal mb-2">دسته‌بندی‌های کالا:</h4>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => updateFilter('category', '')}
                    className={`w-full text-right text-xs py-2 px-3 rounded-xl transition-colors flex items-center justify-between ${
                      !selectedCategory ? 'bg-pink-50 text-beauty-primary font-bold' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <span>همه دسته‌ها</span>
                    {!selectedCategory && <Check className="w-3.5 h-3.5 text-beauty-primary" />}
                  </button>
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat._id}
                      onClick={() => updateFilter('category', cat.slug)}
                      className={`w-full text-right text-xs py-2 px-3 rounded-xl transition-colors flex items-center justify-between ${
                        selectedCategory === cat.slug
                          ? 'bg-pink-50 text-beauty-primary font-bold'
                          : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <span>{cat.nameFa}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-gray-400">({toPersianDigits(cat.itemCount || 0)})</span>
                        {selectedCategory === cat.slug && <Check className="w-3.5 h-3.5 text-beauty-primary" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* برندها با سرچ و شمارنده */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-beauty-charcoal flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-beauty-primary" />
                    <span>برند کالا:</span>
                  </h4>
                  {selectedBrand && (
                    <button
                      type="button"
                      onClick={() => updateFilter('brand', '')}
                      className="text-[10px] text-beauty-primary font-medium hover:underline"
                    >
                      حذف برند
                    </button>
                  )}
                </div>

                {/* Selected Brand Pill */}
                {selectedBrand && (
                  <div className="mb-2 p-2 bg-pink-50 border border-pink-200 rounded-xl flex items-center justify-between text-xs font-bold text-beauty-primary">
                    <span className="truncate">انتخاب: {currentBrandObj?.nameFa || selectedBrand}</span>
                    <button
                      type="button"
                      onClick={() => updateFilter('brand', '')}
                      className="text-gray-400 hover:text-red-500 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="relative mb-2">
                  <input
                    type="text"
                    placeholder="جستجوی نام برند..."
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                    className="w-full text-xs py-2 pr-8 pl-7 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-beauty-primary"
                  />
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-2.5" />
                  {brandSearch && (
                    <button
                      type="button"
                      onClick={() => setBrandSearch('')}
                      className="absolute left-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => updateFilter('brand', '')}
                    className={`w-full text-right text-xs py-1.5 px-2.5 rounded-xl transition-colors flex items-center justify-between ${
                      !selectedBrand ? 'bg-pink-50 text-beauty-primary font-bold' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <span>همه برندها</span>
                    {!selectedBrand && <Check className="w-3.5 h-3.5 text-beauty-primary" />}
                  </button>
                  {filteredBrands.map((b) => {
                    const isSelected =
                      selectedBrand === b.slug ||
                      selectedBrand === b.nameFa ||
                      (b.nameEn && selectedBrand.toLowerCase() === b.nameEn.toLowerCase());
                    return (
                      <button
                        type="button"
                        key={b._id}
                        onClick={() => toggleBrand(b.slug)}
                        className={`w-full text-right text-xs py-1.5 px-2.5 rounded-xl transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'bg-pink-50 text-beauty-primary font-bold'
                            : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <span className="truncate">{b.nameFa} {b.nameEn ? `(${b.nameEn})` : ''}</span>
                        <div className="flex items-center gap-1.5 shrink-0 mr-1">
                          {b.productCount > 0 && (
                            <span className={`text-[10px] ${isSelected ? 'text-beauty-primary' : 'text-gray-400'}`}>
                              ({toPersianDigits(b.productCount)})
                            </span>
                          )}
                          {isSelected && <Check className="w-3.5 h-3.5 text-beauty-primary shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sticky Drawer Footer */}
            <div className="p-4 border-t border-gray-100 bg-white flex gap-2">
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex-1 py-3 rounded-2xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
              >
                پاکسازی فیلترها
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-[2] py-3 rounded-2xl bg-gradient-to-r from-[#EA3788] to-[#FF6B8B] text-white text-xs font-bold shadow-md shadow-pink-500/25 active:scale-95 transition-transform"
              >
                مشاهده {toPersianDigits(pagination.total || 0)} کالا
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
