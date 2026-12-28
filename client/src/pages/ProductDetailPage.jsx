import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getProductBySlug } from '../services/api';
import { formatPrice, toPersianDigits } from '../utils/formatters';
import { useCartStore } from '../store/useCartStore';
import { useWishlistStore } from '../store/useWishlistStore';
import ProductCard from '../components/common/ProductCard';
import SEO from '../components/common/SEO';
import {
  Star,
  ShoppingBag,
  Heart,
  ShieldCheck,
  Truck,
  Sparkles,
  RotateCcw,
  Check,
  Loader2,
  ChevronRight,
} from 'lucide-react';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('desc');
  const [added, setAdded] = useState(false);

  const addToCart = useCartStore((state) => state.addToCart);
  const { toggleWishlist, isInWishlist } = useWishlistStore();

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      try {
        const res = await getProductBySlug(slug);
        if (res.success) {
          setProduct(res.product);
          setRelated(res.related || []);
          setSelectedImage(0);
          setQuantity(1);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-beauty-primary animate-spin" />
        <span className="text-sm font-bold text-beauty-charcoal">در حال بارگذاری اطلاعات محصول...</span>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-3xl text-center shadow-card border border-beauty-border-dim/40">
        <h2 className="text-lg font-bold mb-2">محصول مورد نظر یافت نشد.</h2>
        <Link to="/shop" className="inline-block mt-4 bg-beauty-primary text-white text-xs font-bold px-6 py-2.5 rounded-btn">
          بازگشت به فروشگاه
        </Link>
      </div>
    );
  }

  const inWishlist = isInWishlist(product._id);

  const maxStock = product.stock !== undefined && product.stock !== null
    ? Number(product.stock)
    : (product.stockCount !== undefined && product.stockCount !== null ? Number(product.stockCount) : Infinity);
  const isOutOfStock = !product.inStock || maxStock <= 0;

  const handleAdd = () => {
    if (isOutOfStock) return;
    const result = addToCart(product, quantity);
    if (result && result.success === false) {
      alert(result.message);
      return;
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const cleanDescription = (product.description || `${product.nameFa} با کیفیت عالی و اصالت تضمینی در فروشگاه سلورا بیوتی`)
    .replace(/<[^>]*>?/gm, '')
    .trim()
    .slice(0, 160);

  const productUrl = `https://selurabeauty.ir/product/${encodeURIComponent(product.slug)}`;
  const mainImage = product.images?.[0]
    ? (product.images[0].startsWith('http') ? product.images[0] : `https://selurabeauty.ir${product.images[0].startsWith('/') ? '' : '/'}${product.images[0]}`)
    : 'https://selurabeauty.ir/demo-assets/logo.png';

  const productSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.nameFa,
        image: product.images?.map((img) =>
          img.startsWith('http') ? img : `https://selurabeauty.ir${img.startsWith('/') ? '' : '/'}${img}`
        ),
        description: cleanDescription,
        sku: product.sku || product._id,
        brand: {
          '@type': 'Brand',
          name: product.brand || 'سلورا بیوتی',
        },
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'IRR',
          price: (product.salePrice || product.price) * 10,
          availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
        ...(product.reviewCount > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: product.rating || 5,
                reviewCount: product.reviewCount || 1,
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'خانه',
            item: 'https://selurabeauty.ir/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: product.category || 'فروشگاه',
            item: `https://selurabeauty.ir/shop?category=${encodeURIComponent(product.categorySlug || product.category)}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.nameFa,
            item: productUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <SEO
        title={product.nameFa}
        description={cleanDescription}
        keywords={`${product.nameFa}, ${product.brand}, ${product.category}, خرید ${product.nameFa}, سلورا بیوتی`}
        canonical={productUrl}
        ogImage={mainImage}
        ogType="product"
        schema={productSchema}
      />

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-beauty-gray mb-8">
        <Link to="/" className="hover:text-beauty-primary">خانه</Link>
        <ChevronRight className="w-3 h-3 rotate-180" />
        <Link to="/shop" className="hover:text-beauty-primary">فروشگاه</Link>
        <ChevronRight className="w-3 h-3 rotate-180" />
        <Link to={`/shop?category=${product.categorySlug}`} className="hover:text-beauty-primary">
          {product.category}
        </Link>
        <ChevronRight className="w-3 h-3 rotate-180" />
        <span className="font-bold text-beauty-charcoal truncate">{product.nameFa}</span>
      </nav>

      {/* Main Product Box */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 md:p-10 border border-beauty-border-dim/40 shadow-card mb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          {/* Gallery Right */}
          <div className="space-y-4">
            <div className="relative rounded-3xl overflow-hidden bg-beauty-bg/50 border border-beauty-border-dim/40 p-4">
              <img
                src={product.images?.[selectedImage] || product.images?.[0]}
                alt={product.nameFa}
                className={`w-full h-80 sm:h-96 object-contain mx-auto mix-blend-multiply transition-all duration-300 ${
                  isOutOfStock ? 'grayscale-[45%] opacity-70' : ''
                }`}
              />
              {isOutOfStock && (
                <div className="absolute inset-0 bg-white/45 backdrop-blur-[2px] flex items-center justify-center rounded-3xl z-10 pointer-events-none">
                  <span className="bg-rose-600 text-white text-base sm:text-lg font-black px-6 py-2 rounded-full shadow-lg border border-white/50 tracking-wider">
                    ناموجود
                  </span>
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {product.images?.length > 1 && (
              <div className="flex items-center gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`w-20 h-20 rounded-2xl p-2 border-2 transition-all bg-beauty-bg/30 ${
                      selectedImage === idx
                        ? 'border-beauty-primary shadow-sm scale-105'
                        : 'border-transparent hover:border-pink-200'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-contain mix-blend-multiply" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info Left */}
          <div className="flex flex-col justify-between space-y-6">
            <div>
              {/* Brand & Stock */}
              <div className="flex items-center justify-between mb-2">
                <Link
                  to={`/shop?brand=${product.brandSlug}`}
                  className="text-xs font-bold text-beauty-primary hover:underline"
                >
                  برند: {product.brand}
                </Link>
                {!isOutOfStock ? (
                  <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-beauty-secondary-dark text-xs font-bold px-3 py-1 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-beauty-secondary animate-pulse" />
                    <span>موجود در انبار بیوتی‌شاپ</span>
                  </span>
                ) : (
                  <span className="text-xs font-bold text-red-500 bg-red-50 px-3 py-1 rounded-full">
                    ناموجود
                  </span>
                )}
              </div>

              {/* Titles */}
              <h1 className="text-xl sm:text-2xl font-black text-beauty-charcoal leading-snug mb-1">
                {product.nameFa}
              </h1>
              <p className="font-satoshi text-sm text-beauty-gray mb-4" dir="ltr">
                {product.nameEn}
              </p>

              {/* Rating & SKU */}
              <div className="flex items-center gap-4 text-xs text-beauty-gray pb-4 border-b border-gray-100">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-beauty-charcoal">{toPersianDigits(product.rating || 5)}</span>
                  <span>({toPersianDigits(product.reviewCount || 0)} دیدگاه ثبت‌شده)</span>
                </div>
                {product.sku && (
                  <div className="font-satoshi">
                    کد کالا: <span className="font-bold text-beauty-charcoal">{product.sku}</span>
                  </div>
                )}
              </div>

              {/* Price Box */}
              <div className="my-6 p-4 rounded-2xl bg-pink-50/50 border border-pink-100/80 flex items-center justify-between">
                <div>
                  <span className="text-xs text-beauty-gray block mb-1">قیمت نهایی برای شما:</span>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-2xl font-black text-beauty-primary">
                      {formatPrice(product.salePrice || product.price)}
                    </span>
                    {product.salePrice && product.price > product.salePrice && (
                      <span className="text-sm text-gray-400 line-through">
                        {formatPrice(product.price)}
                      </span>
                    )}
                  </div>
                </div>

                {product.volume && (
                  <span className="text-xs font-bold text-beauty-charcoal bg-white px-3 py-1.5 rounded-xl shadow-sm">
                    حجم: {product.volume}
                  </span>
                )}
              </div>

              {/* Quantity Selector & Add to Cart */}
              <div className="flex flex-wrap items-center gap-4">
                {/* Quantity */}
                <div className="flex items-center border border-gray-200 rounded-2xl bg-beauty-bg p-1">
                  <button
                    disabled={isOutOfStock || (maxStock !== Infinity && quantity >= maxStock)}
                    onClick={() => {
                      if (maxStock === Infinity || quantity < maxStock) setQuantity(quantity + 1);
                    }}
                    className={`w-8 h-8 rounded-xl bg-white text-beauty-charcoal flex items-center justify-center font-bold ${
                      isOutOfStock || (maxStock !== Infinity && quantity >= maxStock)
                        ? 'opacity-40 cursor-not-allowed'
                        : 'hover:bg-pink-50'
                    }`}
                  >
                    +
                  </button>
                  <span className="w-10 text-center font-bold text-sm">
                    {toPersianDigits(isOutOfStock ? 0 : quantity)}
                  </span>
                  <button
                    disabled={isOutOfStock || quantity <= 1}
                    onClick={() => quantity > 1 && setQuantity(quantity - 1)}
                    className={`w-8 h-8 rounded-xl bg-white text-beauty-charcoal flex items-center justify-center font-bold ${
                      isOutOfStock || quantity <= 1
                        ? 'opacity-40 cursor-not-allowed'
                        : 'hover:bg-pink-50'
                    }`}
                  >
                    -
                  </button>
                </div>

                {/* Stock count display */}
                {!isOutOfStock && maxStock !== Infinity && maxStock > 0 && maxStock <= 10 && (
                  <p className="w-full text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 font-bold text-center">
                    ⚠️ تنها {toPersianDigits(maxStock)} عدد در انبار موجود است
                  </p>
                )}

                {/* Main CTA */}
                <button
                  onClick={handleAdd}
                  disabled={isOutOfStock}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-btn text-sm font-bold transition-all shadow-md ${
                    isOutOfStock
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : added
                      ? 'bg-beauty-secondary text-white'
                      : 'bg-beauty-primary hover:bg-beauty-primary-dark text-white shadow-glow-primary hover:scale-[1.02]'
                  }`}
                >
                  {isOutOfStock ? (
                    <span>ناموجود</span>
                  ) : added ? (
                    <>
                      <Check className="w-5 h-5" />
                      <span>با موفقیت به سبد خرید اضافه شد!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-5 h-5" />
                      <span>افزودن به سبد خرید</span>
                    </>
                  )}
                </button>

                {/* Wishlist Button */}
                <button
                  onClick={() => toggleWishlist(product)}
                  className={`p-3 rounded-2xl border transition-colors ${
                    inWishlist
                      ? 'bg-pink-50 border-beauty-primary text-beauty-primary'
                      : 'border-gray-200 text-gray-400 hover:text-beauty-primary'
                  }`}
                  title="نشان کردن محصول"
                >
                  <Heart className={`w-5 h-5 ${inWishlist ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>

            {/* 4 Trust Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-gray-100">
              <div className="flex items-center gap-2 text-[11px] text-beauty-charcoal">
                <ShieldCheck className="w-4 h-4 text-beauty-primary shrink-0" />
                <span>ضمانت اصالت ۱۰۰٪</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-beauty-charcoal">
                <Truck className="w-4 h-4 text-beauty-secondary shrink-0" />
                <span>ارسال سریع</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-beauty-charcoal">
                <RotateCcw className="w-4 h-4 text-beauty-primary shrink-0" />
                <span>۷ روز بازگشت وجه</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-beauty-charcoal">
                <Sparkles className="w-4 h-4 text-beauty-secondary shrink-0" />
                <span>مشاوره تخصصی رایگان</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-beauty-border-dim/40 shadow-card mb-12">
        <div className="flex items-center gap-4 border-b border-gray-200 pb-4 mb-6 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('desc')}
            className={`text-sm font-bold pb-2 transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'desc'
                ? 'border-beauty-primary text-beauty-primary'
                : 'border-transparent text-gray-500 hover:text-beauty-charcoal'
            }`}
          >
            توضیحات تخصصی محصول
          </button>
          <button
            onClick={() => setActiveTab('specs')}
            className={`text-sm font-bold pb-2 transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'specs'
                ? 'border-beauty-primary text-beauty-primary'
                : 'border-transparent text-gray-500 hover:text-beauty-charcoal'
            }`}
          >
            مشخصات فنی و ویژگی‌ها
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`text-sm font-bold pb-2 transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'reviews'
                ? 'border-beauty-primary text-beauty-primary'
                : 'border-transparent text-gray-500 hover:text-beauty-charcoal'
            }`}
          >
            دیدگاه‌های خریداران ({toPersianDigits(product.reviewCount || 0)})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'desc' && (
          <div className="space-y-4 text-sm text-beauty-charcoal leading-relaxed max-w-4xl text-justify">
            <p>{product.description}</p>
            {product.usageGuide && (
              <div className="p-4 rounded-2xl bg-beauty-bg mt-4 border border-gray-100">
                <h5 className="font-bold text-beauty-primary mb-1">نحوه و دستور مصرف:</h5>
                <p className="text-xs text-gray-600">{product.usageGuide}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'specs' && (
          <div className="max-w-2xl">
            <div className="divide-y divide-gray-100 border border-gray-200 rounded-2xl overflow-hidden">
              {product.attributes?.map((attr, idx) => (
                <div key={idx} className="grid grid-cols-3 p-3 text-xs">
                  <span className="text-gray-400 font-medium">{attr.name}</span>
                  <span className="col-span-2 font-bold text-beauty-charcoal">{attr.value}</span>
                </div>
              ))}
              {product.volume && (
                <div className="grid grid-cols-3 p-3 text-xs">
                  <span className="text-gray-400 font-medium">حجم محصول</span>
                  <span className="col-span-2 font-bold text-beauty-charcoal">{product.volume}</span>
                </div>
              )}
              <div className="grid grid-cols-3 p-3 text-xs">
                <span className="text-gray-400 font-medium">برند</span>
                <span className="col-span-2 font-bold text-beauty-charcoal">{product.brand}</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-pink-50/40 border border-pink-100">
              <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
              <div>
                <span className="font-bold text-sm text-beauty-charcoal">
                  امتیاز {toPersianDigits(product.rating || 5)} از ۵
                </span>
                <p className="text-xs text-gray-500">بر اساس رضایت خریداران تایید شده بیوتی‌شاپ</p>
              </div>
            </div>
            <p className="text-xs text-gray-500">
              تمامی خریداران این محصول می‌توانند پس از تحویل کالا، دیدگاه و تجربه مصرف خود را در این بخش ثبت نمایند.
            </p>
          </div>
        )}
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mb-12">
          <h3 className="text-lg sm:text-xl font-black text-beauty-charcoal mb-6">
            محصولات مکمل و مشابه
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
