import React from 'react';
import { Link } from 'react-router-dom';

export default function CategoryCircles() {
  const catItems = [
    {
      id: 1,
      nameFa: 'محصولات آرایشی',
      slug: 'arayesh',
      image: '/demo-assets/arayesh-173x300.png',
    },
    {
      id: 2,
      nameFa: 'مراقبت از پوست',
      slug: 'skin-care',
      image: '/demo-assets/skin-care.png',
    },
    {
      id: 3,
      nameFa: 'مراقب از مو',
      slug: 'hair-care',
      image: '/demo-assets/hair-care.png',
    },
    {
      id: 4,
      nameFa: 'عطر و ادکلن',
      slug: 'perfum',
      image: '/demo-assets/perfum.png',
    },
  ];

  return (
    <section className="product-cats no-gray mb-10">
      <div className="d-flex flex-wrap justify-content-between">
        <div className="head-cat">
          <div className="head-cat-inner">
            <b>دسته بندی محــصولات</b>
            <span>Product Category</span>
          </div>
        </div>

        <div className="cat-items d-flex justify-content-between">
          {catItems.map((cat) => (
            <div key={cat.id} className="cat-item">
              <Link to={`/shop?category=${cat.slug}`}>
                <img
                  src={cat.image}
                  className="cat-image"
                  alt={cat.nameFa}
                  onError={(e) => {
                    e.target.src = '/demo-assets/cream.png';
                  }}
                />
                <span>{cat.nameFa}</span>
              </Link>
            </div>
          ))}
        </div>

        <Link className="btn-outline-light" to="/shop">
          <div className="inner">
            <span>
              مشاهده<br />
              هـــمـــــه
            </span>
            <svg xmlns="http://www.w3.org/2000/svg" width="46" height="13" viewBox="0 0 46 13" fill="none" aria-hidden="true">
              <path fillRule="evenodd" clipRule="evenodd" d="M6.6563 0.200841C6.92409 0.468629 6.92409 0.902799 6.6563 1.17059L2.34118 5.48571H44.5C44.8787 5.48571 45.1857 5.79272 45.1857 6.17143C45.1857 6.55014 44.8787 6.85714 44.5 6.85714H2.34118L6.6563 11.1723C6.92409 11.4401 6.92409 11.8742 6.6563 12.142C6.38851 12.4098 5.95434 12.4098 5.68656 12.142L0.200841 6.6563C-0.066947 6.38851 -0.066947 5.95434 0.200841 5.68656L5.68656 0.200841C5.95434 -0.066947 6.38851 -0.066947 6.6563 0.200841Z" fill="url(#paint0_05723f7)" />
              <defs>
                <linearGradient id="paint0_05723f7" x1="0" y1="6.17143" x2="45.1857" y2="6.17143" gradientUnits="userSpaceOnUse">
                  <stop className="svg-btn-icon" stopColor="var(--sec-color)" />
                  <stop offset="0.725" stopColor="white" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </Link>
      </div>
    </section>
  );
}
