import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function MultiCategoryGrid({ products = [] }) {
  const defaultCategories = [
    {
      id: 1,
      title: 'محصولات آرایشی',
      categorySlug: 'arayesh',
      accentColor: 'border-beauty-primary text-beauty-primary hover:bg-beauty-primary hover:text-white',
      items: [
        {
          nameFa: 'کرم پودر دو سه',
          slug: 'doucce-foundation-cream',
          image: '/uploads/products/BSA-1001-main.jpg',
        },
        {
          nameFa: 'تینت لب اسنس',
          slug: 'essence-lip-tint',
          image: '/uploads/products/BSA-1002-main.jpg',
        },
        {
          nameFa: 'رژ لب مایع کویدن',
          slug: 'covidien-liquid-lipstick',
          image: '/uploads/products/BSA-1003-main.jpg',
        },
        {
          nameFa: 'پودر فیکس تثبیت کننده مک',
          slug: 'mac-studio-fix-powder',
          image: '/uploads/products/BSA-1031-main.jpg',
        },
      ],
    },
    {
      id: 2,
      title: 'مراقبت از پوست',
      categorySlug: 'skin-care',
      accentColor: 'border-beauty-secondary text-beauty-secondary hover:bg-beauty-secondary hover:text-white',
      items: [
        {
          nameFa: 'کرم آبرسان انار',
          slug: 'pomegranate-hydrating-cream',
          image: '/uploads/products/BSA-1011-main.jpg',
        },
        {
          nameFa: 'آبرسان هیالورونیک اسید',
          slug: 'hyaluronic-acid-cream',
          image: '/uploads/products/BSA-1012-main.jpg',
        },
        {
          nameFa: 'ماسک شب وایت ترافل',
          slug: 'bioaqua-white-truffle-mask',
          image: '/uploads/products/BSA-1014-main.jpg',
        },
        {
          nameFa: 'بالم لب فانتزی طرح گربه',
          slug: 'cute-cat-lip-balm',
          image: '/uploads/products/BSA-1038-main.jpg',
        },
      ],
    },
    {
      id: 3,
      title: 'بهداشت و مراقبت بدن',
      categorySlug: 'body-care',
      accentColor: 'border-beauty-primary text-beauty-primary hover:bg-beauty-primary hover:text-white',
      items: [
        {
          nameFa: 'رول ضد تعریق زنانه نیوا',
          slug: 'nivea-pearl-beauty-roll-on',
          image: '/uploads/products/BSA-1008-main.jpg',
        },
        {
          nameFa: 'رول ضد تعریق مردانه نیوا سیلور',
          slug: 'nivea-silver-protect-roll-on',
          image: '/uploads/products/BSA-1009-main.jpg',
        },
        {
          nameFa: 'کره بدن عطری یارا',
          slug: 'yara-perfumed-body-butter',
          image: '/uploads/products/BSA-1027-main.jpg',
        },
        {
          nameFa: 'دستمال مرطوب ۴۲ برگ',
          slug: 'cleansing-wet-wipes-42pcs',
          image: '/uploads/products/BSA-1028-main.jpg',
        },
      ],
    },
    {
      id: 4,
      title: 'ابزار آرایشی و مو',
      categorySlug: 'makeup-tools',
      accentColor: 'border-beauty-secondary text-beauty-secondary hover:bg-beauty-secondary hover:text-white',
      items: [
        {
          nameFa: 'تراش دوقلو مخزن دار دراگون',
          slug: 'dragon-dual-sharpener',
          image: '/uploads/products/BSA-1020-main.jpg',
        },
        {
          nameFa: 'بیگودی فومی فر کننده مو',
          slug: 'heatless-foam-hair-roller',
          image: '/uploads/products/BSA-1034-main.jpg',
        },
        {
          nameFa: 'پد کانسیلر ۴ عددی',
          slug: 'concealer-sponge-puff-4pcs',
          image: '/uploads/products/BSA-1035-main.jpg',
        },
        {
          nameFa: 'تیغ اصلاح ابرو و صورت',
          slug: 'eyebrow-facial-razor',
          image: '/uploads/products/BSA-1036-main.jpg',
        },
      ],
    },
  ];

  // Dynamically attach matching real products if available
  const cards = defaultCategories.map((cat) => {
    if (products && products.length > 0) {
      const matching = products.filter((p) => {
        if (cat.categorySlug === 'arayesh') {
          return p.categorySlug === 'arayesh' || p.category?.includes('آرایشی');
        }
        if (cat.categorySlug === 'skin-care') {
          return p.categorySlug === 'skin-care' || p.category?.includes('پوست');
        }
        if (cat.categorySlug === 'body-care') {
          return (
            p.categorySlug === 'body-care' ||
            p.categorySlug === 'personal-care' ||
            p.category?.includes('بدن') ||
            p.category?.includes('بهداشت')
          );
        }
        if (cat.categorySlug === 'makeup-tools') {
          return (
            p.categorySlug === 'makeup-tools' ||
            p.categorySlug === 'hair-care' ||
            p.category?.includes('ابزار') ||
            p.category?.includes('مو') ||
            p.category?.includes('عطر')
          );
        }
        return false;
      });

      if (matching.length >= 4) {
        return {
          ...cat,
          items: matching.slice(0, 4).map((m) => ({
            nameFa: m.nameFa,
            slug: m.slug,
            image: m.images?.[0] || '/demo-assets/p-1.png',
          })),
        };
      }
    }
    return cat;
  });

  return (
    <section className="mb-12">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card) => (
          <div
            key={card.id}
            className="bg-white rounded-3xl p-5 border border-gray-100 shadow-card flex flex-col justify-between hover:shadow-card-hover transition-all duration-300"
          >
            {/* Top Title */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <h4 className="font-black text-sm text-beauty-charcoal">{card.title}</h4>
              <Link
                to={`/shop?category=${card.categorySlug}`}
                className="text-xs text-gray-400 hover:text-beauty-primary flex items-center gap-1 transition-colors"
              >
                <span>مشاهده</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* 2x2 Grid of Product Images */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              {card.items.map((item, i) => (
                <Link
                  key={i}
                  to={`/product/${item.slug}`}
                  title={item.nameFa}
                  className="group bg-beauty-bg/60 hover:bg-pink-50/50 rounded-2xl p-2 h-28 flex items-center justify-center transition-all duration-300 border border-transparent hover:border-pink-200"
                >
                  <img
                    src={item.image}
                    alt={item.nameFa}
                    className="max-h-24 max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      e.target.src = '/demo-assets/p-1.png';
                    }}
                  />
                </Link>
              ))}
            </div>

            {/* Bottom Button */}
            <Link
              to={`/shop?category=${card.categorySlug}`}
              className={`w-full py-2.5 rounded-xl border text-xs font-bold text-center block transition-all shadow-xs ${card.accentColor}`}
            >
              مشاهده محصولات {card.title}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
