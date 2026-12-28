import React from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import ProductCard from '../common/ProductCard';

export default function ProductCarouselSection({
  title = 'جدیدترین محصولات',
  subtitle = 'New Products',
  products = [],
  linkTo = '/shop',
}) {
  if (!products || products.length === 0) return null;

  return (
    <div className="elementor-widget-container mb-5 mt-5">
      <section className="product-slider">
        <div className="d-flex flex-wrap justify-content-between align-items-center">
          <div className="head-product-slider">
            <svg xmlns="http://www.w3.org/2000/svg" width="31" height="47" viewBox="0 0 31 47" fill="none">
              <path d="M13.1301 30.55C16.1338 33.5784 16.1338 38.4883 13.1301 41.5167L7.69143 47L2.25277 41.5167C-0.750923 38.4883 -0.750923 33.5784 2.25277 30.55L7.69143 25.0667L13.1301 30.55Z" fill="#EA3788"/>
              <path d="M25.5613 28.9833C22.5576 32.0117 17.6877 32.0117 14.684 28.9833L9.24535 23.5L14.684 18.0167C17.6877 14.9883 22.5576 14.9883 25.5613 18.0167L31 23.5L25.5613 28.9833Z" fill="#EA3788"/>
              <path d="M13.1301 5.48333C16.1338 8.51169 16.1338 13.4216 13.1301 16.45L7.69143 21.9333L2.25277 16.45C-0.750923 13.4216 -0.750923 8.51169 2.25277 5.48333L7.69143 0L13.1301 5.48333Z" fill="#FF6B8B"/>
            </svg>
            <div className="head-product-slider-inner">
              <b className="title">{title}</b>
              <span className="subtitle">{subtitle}</span>
            </div>
          </div>
          <Link className="btn-outline-light" to={linkTo}>
            <div className="inner">
              <span>مشاهده<br />هـــمـــــه</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="46" height="13" viewBox="0 0 46 13" fill="none">
                <path fillRule="evenodd" clipRule="evenodd" d="M6.6563 0.200841C6.92409 0.468629 6.92409 0.902799 6.6563 1.17059L2.34118 5.48571H44.5C44.8787 5.48571 45.1857 5.79272 45.1857 6.17143C45.1857 6.55014 44.8787 6.85714 44.5 6.85714H2.34118L6.6563 11.1723C6.92409 11.4401 6.92409 11.8742 6.6563 12.142C6.38851 12.4098 5.95434 12.4098 5.68656 12.142L0.200841 6.6563C-0.066947 6.38851 -0.066947 5.95434 0.200841 5.68656L5.68656 0.200841C5.95434 -0.066947 6.38851 -0.066947 6.6563 0.200841Z" fill="url(#paint_ce1b943)" />
                <defs>
                  <linearGradient id="paint_ce1b943" x1="0" y1="6.17143" x2="45.1857" y2="6.17143" gradientUnits="userSpaceOnUse">
                    <stop className="svg-btn-icon" stopColor="var(--sec-color)" />
                    <stop offset="0.725" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </Link>
        </div>
        <div className="body-product-slider">
          <Swiper
            className="product-slider-swiper"
            data-mobile-layout="grid"
            slidesPerView={2.15}
            spaceBetween={10}
            breakpoints={{
              480: { slidesPerView: 2.3, spaceBetween: 12 },
              576: { slidesPerView: 2.5, spaceBetween: 15 },
              768: { slidesPerView: 3.5, spaceBetween: 18 },
              992: { slidesPerView: 4.5, spaceBetween: 20 },
              1200: { slidesPerView: 5.5, spaceBetween: 20 },
            }}
          >
            {products.map((prod) => (
              <SwiperSlide key={prod._id}>
                <ProductCard product={prod} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </section>
    </div>
  );
}
