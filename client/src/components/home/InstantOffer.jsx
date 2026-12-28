import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import { formatNumber } from '../../utils/formatters';

export default function InstantOffer({ product }) {
  const addItem = useCartStore((state) => state.addItem);
  const [added, setAdded] = useState(false);

  if (!product) return null;
  const displayProd = product;

  const isOutOfStock =
    displayProd.inStock === false ||
    (displayProd.stock !== undefined && displayProd.stock !== null && Number(displayProd.stock) <= 0) ||
    (displayProd.stockCount !== undefined && displayProd.stockCount !== null && Number(displayProd.stockCount) <= 0);

  const handleAdd = (e) => {
    e.preventDefault();
    if (isOutOfStock) return;

    const res = addItem(displayProd, 1);
    if (res && res.success === false) {
      alert(res.message);
      return;
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const currentPrice = displayProd.salePrice || displayProd.price;
  const hasDiscount = displayProd.salePrice && displayProd.price > displayProd.salePrice;

  return (
    <section className="instant-offer">
      <div className="instant-offer-title">پیشنهاد لحظه ای</div>
      <div className="swiper instant-offer-swiper">
        <div className="swiper-wrapper">
          <div className="swiper-slide">
            <div className={`main-product-box ${isOutOfStock ? 'is-out-of-stock' : ''}`}>
              <Link className="product-cat" to={`/shop?category=${displayProd.categorySlug || displayProd.categoryFa}`}>
                {displayProd.categoryFa || displayProd.category}
              </Link>

              <Link className="product-img relative block overflow-hidden" to={`/product/${displayProd.slug || displayProd._id}`}>
                <img
                  src={displayProd.images?.[0] || '/demo-assets/p-1.png'}
                  alt={displayProd.nameFa}
                  className={`transition-all duration-300 ${isOutOfStock ? 'grayscale-[45%] opacity-70' : ''}`}
                  onError={(e) => {
                    e.target.src = '/demo-assets/p-1.png';
                  }}
                />

                {isOutOfStock && (
                  <div className="absolute inset-0 bg-white/45 backdrop-blur-[1.5px] flex items-center justify-center rounded-2xl z-10 pointer-events-none">
                    <span className="bg-rose-600 text-white text-xs sm:text-sm font-black px-3.5 py-1.5 rounded-full shadow-md tracking-wide border border-white/50">
                      ناموجود
                    </span>
                  </div>
                )}
              </Link>

              <h3 className="product-name">
                <Link to={`/product/${displayProd.slug || displayProd._id}`}>
                  <span className={`fa ${isOutOfStock ? 'text-gray-500' : ''}`}>{displayProd.nameFa}</span>
                </Link>
              </h3>

              <div className="info">
                <span className={`price ${isOutOfStock ? 'opacity-50' : ''}`}>
                  <ins aria-hidden="true">
                    <span className="woocommerce-Price-amount amount">
                      <bdi>{formatNumber(currentPrice)}</bdi>
                      <span className="woocommerce-Price-currencySymbol">تومان</span>
                    </span>
                  </ins>
                  {hasDiscount && (
                    <del aria-hidden="true">
                      <span className="woocommerce-Price-amount amount">
                        <bdi>{formatNumber(displayProd.price)}</bdi>
                      </span>
                    </del>
                  )}
                </span>

                {isOutOfStock ? (
                  <button
                    type="button"
                    disabled
                    className="btn !bg-gray-100 !text-gray-400 !border-gray-200 !cursor-not-allowed !shadow-none font-bold text-xs"
                  >
                    ناموجود
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleAdd}
                    className={`btn btn-primary ${added ? 'btn-added' : ''}`}
                  >
                    {added ? 'اضافه شد' : 'افزودن به سبد خرید'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
