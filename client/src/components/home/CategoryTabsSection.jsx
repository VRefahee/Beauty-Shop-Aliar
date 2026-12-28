import React, { useState } from 'react';
import ProductCard from '../common/ProductCard';
import { Sparkles } from 'lucide-react';

export default function CategoryTabsSection({ products = [], categories = [] }) {
  const [activeTab, setActiveTab] = useState('all');

  const filteredProducts =
    activeTab === 'all'
      ? products
      : products.filter((p) => p.categorySlug === activeTab);

  return (
    <section className="mb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-pink-100 text-beauty-primary flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <h3 className="text-lg sm:text-xl font-black text-beauty-charcoal">
            ویترین محصولات بر اساس دسته‌بندی
          </h3>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'all'
                ? 'bg-beauty-primary text-white shadow-glow-primary'
                : 'bg-white text-beauty-charcoal hover:bg-gray-100 border border-gray-200'
            }`}
          >
            همه محصولات
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              onClick={() => setActiveTab(cat.slug)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                activeTab === cat.slug
                  ? 'bg-beauty-primary text-white shadow-glow-primary'
                  : 'bg-white text-beauty-charcoal hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {cat.nameFa}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Products */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
        {filteredProducts.slice(0, 8).map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>
    </section>
  );
}
