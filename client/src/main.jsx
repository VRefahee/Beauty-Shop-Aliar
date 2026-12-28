import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Original Theme & Elementor CSS files
import './assets/css/bootstrap.rtl.min.css'
import './assets/css/dynamic-styles.css'
import './assets/css/style.css'
import './assets/css/frontend.min.css'
import './assets/css/post-5.css'
import './assets/css/post-13.css'
import './assets/css/slider.css'
import './assets/css/product-cart-main.css'
import './assets/css/product-cart-2.css'
import './assets/css/product-cart-horizontal.css'
import './assets/css/product-cart-horizontal2.css'
import './assets/css/product-slider.css'
import './assets/css/product-slider-2.css'
import './assets/css/products-by-cat.css'
import './assets/css/amazing-offer.css'
import './assets/css/instant-offer.css'
import './assets/css/feature-box.css'
import './assets/css/product-cats.css'
import './assets/css/most-selected-cats.css'
import './assets/css/most-sell.css'
import './assets/css/best-products.css'
import './assets/css/about.css'
import './assets/css/customer-reviews.css'
import './assets/css/famous-brands.css'
import './assets/css/contact.css'
import './assets/css/news.css'
import './assets/css/order-tracking.css'
import './assets/css/page.css'
import './assets/css/weblog.css'
import './assets/css/teams.css'
import './assets/css/swiper.min.css'

import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
