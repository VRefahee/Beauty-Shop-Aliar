import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, ShoppingBag, ArrowLeft } from 'lucide-react';
import { formatPrice } from '../../utils/formatters';
import { useCartStore } from '../../store/useCartStore';

export default function MostSellsSection({ products = [] }) {
  const addItem = useCartStore((state) => state.addItem);
  const [addedId, setAddedId] = React.useState(null);

  if (!products || products.length === 0) {
    return null;
  }

  const displayProducts = products.slice(0, 4);

  const handleAddToCart = (e, prod) => {
    e.preventDefault();
    const isOutOfStock =
      prod.inStock === false ||
      (prod.stock !== undefined && prod.stock !== null && Number(prod.stock) <= 0) ||
      (prod.stockCount !== undefined && prod.stockCount !== null && Number(prod.stockCount) <= 0);
    if (isOutOfStock) return;

    const res = addItem(prod, 1);
    if (res && res.success === false) {
      alert(res.message);
      return;
    }
    setAddedId(prod._id);
    setTimeout(() => setAddedId(null), 1500);
  };

  return (
    <section className="mb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Most Sells Header Box (Right in RTL) */}
        <div className="lg:col-span-3">
          <div className="h-full bg-white rounded-card p-6 border border-beauty-border-dim/40 shadow-card flex flex-col justify-between items-center text-center relative overflow-hidden group">
            {/* Background Accent */}
            <div className="absolute top-0 right-0 left-0 h-2 bg-gradient-to-r from-beauty-primary via-beauty-secondary to-beauty-peach"></div>

            <div className="pt-4 flex flex-col items-center">
              <div className="w-32 h-28 mb-4 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                <img
                  src="/demo-assets/offer-2.png"
                  alt="پرفروش های هفته"
                  className="max-w-full max-h-full object-contain drop-shadow-md"
                  onError={(e) => {
                    e.target.src = 'https://webintheme.ir/wp/beauty/wp-content/themes/beauty_shop/inc/elementor/img/offer-2.png';
                  }}
                />
              </div>
              <h3 className="text-xl font-black text-beauty-charcoal mb-1">
                پرفروش‌های هفته
              </h3>
              <span className="text-xs font-semibold text-gray-400 font-sans tracking-wide">
                Weekly Most Sell’s
              </span>
              <p className="text-xs text-gray-500 mt-3 leading-relaxed">
                محبوب‌ترین و پرطرفدارترین محصولات آرایشی و مراقبتی منتخب خریداران
              </p>
            </div>

            <Link
              to="/shop"
              className="mt-6 w-full py-2.5 px-4 rounded-xl bg-beauty-background hover:bg-beauty-primary hover:text-white text-beauty-charcoal font-bold text-xs flex items-center justify-center gap-2 transition-colors border border-gray-200 hover:border-transparent"
            >
              <span>مشاهده همه پرفروش‌ها</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* 4 Horizontal Cards Grid (Left in RTL) */}
        <div className="lg:col-span-9">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-full">
            {displayProducts.map((prod) => {
              const isAdded = addedId === prod._id;
              const prodTitle = prod.nameFa || prod.name;
              const prodEn = prod.nameEn || prod.enName;
              const prodImg = prod.images?.[0] || prod.image || '/demo-assets/product-6-2.png';
              const currentPrice = prod.salePrice || prod.price;
              const oldPrice = prod.salePrice ? prod.price : prod.originalPrice;
              const productUrl = `/product/${prod.slug || prod._id}`;
              const isOutOfStock =
                prod.inStock === false ||
                (prod.stock !== undefined && prod.stock !== null && Number(prod.stock) <= 0) ||
                (prod.stockCount !== undefined && prod.stockCount !== null && Number(prod.stockCount) <= 0);

              return (
                <div
                  key={prod._id}
                  className={`bg-white rounded-card p-4 border border-beauty-border-dim/40 shadow-card hover:shadow-hover hover:border-beauty-primary/30 transition-all flex items-center gap-4 group ${
                    isOutOfStock ? 'opacity-90' : ''
                  }`}
                >
                  {/* Thumbnail */}
                  <Link
                    to={productUrl}
                    className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-[#F6F6F6] rounded-2xl p-2 flex items-center justify-center overflow-hidden"
                  >
                    <img
                      src={prodImg}
                      alt={prodTitle}
                      className={`w-full h-full object-contain group-hover:scale-105 transition-transform duration-300 ${
                        isOutOfStock ? 'grayscale-[45%] opacity-70' : ''
                      }`}
                      onError={(e) => {
                        e.target.src = '/demo-assets/product-6-2.png';
                      }}
                    />
                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-white/45 backdrop-blur-[1px] flex items-center justify-center rounded-2xl z-10 pointer-events-none">
                        <span className="bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">
                          ناموجود
                        </span>
                      </div>
                    )}
                  </Link>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
                    <div>
                      <Link to={productUrl}>
                        <h4 className="text-xs sm:text-sm font-bold text-beauty-charcoal line-clamp-2 hover:text-beauty-primary transition-colors leading-snug">
                          {prodTitle}
                        </h4>
                      </Link>
                      {prodEn && (
                        <span className="text-[10px] text-gray-400 font-sans block truncate mt-0.5" dir="ltr">
                          {prodEn}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      {/* Price */}
                      <div className="flex flex-col">
                        <span className={`text-sm font-black text-beauty-charcoal ${isOutOfStock ? 'opacity-50' : ''}`}>
                          {formatPrice(currentPrice)}
                        </span>
                      </div>

                      {/* Add Button */}
                      {isOutOfStock ? (
                        <span className="text-[11px] font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-lg">
                          ناموجود
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => handleAddToCart(e, prod)}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                            isAdded
                              ? 'bg-beauty-secondary text-white'
                              : 'bg-beauty-primary/10 text-beauty-primary hover:bg-beauty-primary hover:text-white'
                          }`}
                          title="افزودن به سبد خرید"
                        >
                          {isAdded ? (
                            <Check className="w-4 h-4 animate-in zoom-in-50 duration-200" />
                          ) : (
                            <Plus className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
