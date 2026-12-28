import React from 'react';

export default function FeatureBoxes() {
  const features = [
    {
      icon: '/demo-assets/f1.svg',
      title: 'ارسال رایگان',
      desc: 'برای تمامی سفارشات',
    },
    {
      icon: '/demo-assets/f2.svg',
      title: 'ارسال به تمامی نقاط کشور',
      desc: 'از نزدیک ترین تا دورترین',
    },
    {
      icon: '/demo-assets/f3.svg',
      title: 'تنوع محصولات',
      desc: 'همکاری با برندهای مختلف',
    },
    {
      icon: '/demo-assets/f4.svg',
      title: 'پشتیبانی ۲۴ ساعته',
      desc: 'برای تمامی سفارشات',
    },
  ];

  return (
    <section className="features mb-10">
      <div className="features-grid">
        {features.map((item, idx) => (
          <div key={idx} className="feature-box">
            <img
              src={item.icon}
              alt={item.title}
              className="feature-image"
              onError={(e) => {
                e.target.src = `https://webintheme.ir/wp/beauty/wp-content/themes/beauty_shop/inc/elementor/img/f${idx + 1}.svg`;
              }}
            />
            <div className="text">
              <b>{item.title}</b>
              <span>{item.desc}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
