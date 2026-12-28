import React, { useState, useEffect } from 'react';
import HeroSlider from '../components/home/HeroSlider';
import InstantOffer from '../components/home/InstantOffer';
import FeatureBoxes from '../components/home/FeatureBoxes';
import CategoryCircles from '../components/home/CategoryCircles';
import AmazingOfferSection from '../components/home/AmazingOfferSection';
import ProductCarouselSection from '../components/home/ProductCarouselSection';
import MultiCategoryGrid from '../components/home/MultiCategoryGrid';
import FamousBrandsSlider from '../components/home/FamousBrandsSlider';
import AboutPromoSection from '../components/home/AboutPromoSection';
import MostSellsSection from '../components/home/MostSellsSection';
import ContactWaySection from '../components/home/ContactWaySection';
import CustomerReviews from '../components/home/CustomerReviews';
import OrderTrackingBanner from '../components/home/OrderTrackingBanner';
import BlogNewsSection from '../components/home/BlogNewsSection';
import SEO from '../components/common/SEO';
import { getOffers, getCategories, getBrands, getProducts } from '../services/api';
import { Loader2, Sparkles, Flame } from 'lucide-react';

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [offers, setOffers] = useState({
    amazingOffers: [],
    instantOffers: [],
    featured: [],
    bestSellers: [],
  });
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [allProducts, setAllProducts] = useState([]);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [offersRes, catsRes, brandsRes, prodsRes] = await Promise.all([
          getOffers(),
          getCategories(),
          getBrands({ popular: true, limit: 12 }),
          getProducts({ limit: 50 }),
        ]);

        if (offersRes?.success) setOffers(offersRes.data);
        if (catsRes?.success) setCategories(catsRes.categories);
        if (brandsRes?.success) setBrands(brandsRes.brands);
        if (prodsRes?.success) setAllProducts(prodsRes.products);
      } catch (err) {
        console.error('Error loading homepage data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-12 h-12 text-beauty-primary animate-spin" />
        <span className="text-base font-black text-beauty-charcoal">
          در حال بارگذاری فروشگاه بیوتی شاپ...
        </span>
      </div>
    );
  }

  const primaryInstantOffer = offers.instantOffers?.[0] || allProducts[0];
  const newProducts = allProducts.slice(0, 8);
  const popularProducts = allProducts.slice(4, 12);
  const mostSellsProducts = offers.bestSellers?.length >= 4 ? offers.bestSellers : allProducts.slice(2, 6);

  return (
    <div className="container py-3 sm:py-6">
      <SEO
        title="فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی | Selura Beauty"
        description="خرید آنلاین انواع لوازم آرایشی، مراقبت از پوست، مراقبت مو و عطریات اورجینال با بهترین قیمت، ضمانت اصالت کالا و ارسال سریع به سراسر ایران از فروشگاه سلورا بیوتی."
        keywords="لوازم آرایشی, مراقبت پوست, مراقبت مو, سلورا بیوتی, خرید آنلاین لوازم آرایشی, کرم پودر, ریمل, رژ لب, ضد آفتاب"
        canonical="https://selurabeauty.ir/"
        ogType="website"
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization',
              '@id': 'https://selurabeauty.ir/#organization',
              name: 'سلورا بیوتی',
              url: 'https://selurabeauty.ir',
              logo: 'https://selurabeauty.ir/demo-assets/logo.png',
              sameAs: [
                'https://instagram.com/selura.beauty',
                'https://t.me/selurabeauty',
                'https://rubika.ir/selurabeauty',
              ],
            },
            {
              '@type': 'WebSite',
              '@id': 'https://selurabeauty.ir/#website',
              url: 'https://selurabeauty.ir',
              name: 'فروشگاه لوازم آرایشی سلورا بیوتی',
              potentialAction: {
                '@type': 'SearchAction',
                target: 'https://selurabeauty.ir/shop?search={search_term_string}',
                'query-input': 'required name=search_term_string',
              },
            },
          ],
        }}
      />

      {/* Accessible Main Heading for Search Engines */}
      <h1 className="sr-only">فروشگاه لوازم آرایشی و بهداشتی سلورا بیوتی - خرید محصولات اورجینال آرایشی و پوستی</h1>

      {/* 1. Hero Banner Slider & Instant Deal */}
      <div className="row g-3 sm:g-4 mb-4 sm:mb-5">
        <div className="col-lg-8 col-xl-9">
          <HeroSlider />
        </div>
        <div className="col-lg-4 col-xl-3">
          {primaryInstantOffer && <InstantOffer product={primaryInstantOffer} />}
        </div>
      </div>

      {/* 2. 4 Features Benefits Boxes */}
      <FeatureBoxes />

      {/* 3. Category Circles Strip */}
      <CategoryCircles categories={categories} />

      {/* 4. Amazing Offer Carousel (Magenta Section) */}
      <AmazingOfferSection products={offers.amazingOffers} />

      {/* 5. Product Carousel 1: New Products (جدیدترین محصولات) */}
      <ProductCarouselSection
        title="جدیدترین محصولات"
        subtitle="New Products"
        products={newProducts}
        icon={Sparkles}
        linkTo="/shop"
      />

      {/* 6. Multi-Category 2x2 Grid (آرایشی، مراقبت پوست، مراقبت بدن، ابزار و مو) */}
      <MultiCategoryGrid products={allProducts} />

      {/* 7. Famous Brands Slider (برندهای معتبر و محبوب) */}
      <FamousBrandsSlider brands={brands} />

      {/* 8. Product Carousel 2: Popular Products (محبوب‌ترین محصولات) */}
      <ProductCarouselSection
        title="محبوب‌ترین محصولات"
        subtitle="Popular Products"
        products={popularProducts}
        icon={Flame}
        linkTo="/shop?sort=rating"
      />

      {/* 9. About Beauty Shop Promo Section (با تصویر رژ لب و آمارها) */}
      <AboutPromoSection />

      {/* 10. Most Sells Section (پرفروش‌های هفته با کارت‌های افقی) */}
      <MostSellsSection products={mostSellsProducts} />

      {/* 11. Contact Way Section (راه‌های ارتباط با ما و فرم پیام) */}
      <ContactWaySection />

      {/* 12. Customer Reviews Section (نظرات مشتریان با آواتارها) */}
      <CustomerReviews />

      {/* 13. Order Tracking Banner (پیگیری سریع سفارشات) */}
      <OrderTrackingBanner />

      {/* 14. Blog & Notifications Section (اخبار و اطلاعیه‌ها) */}
      <BlogNewsSection />
    </div>
  );
}
