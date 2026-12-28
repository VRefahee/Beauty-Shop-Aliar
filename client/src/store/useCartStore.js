import { create } from 'zustand';
import { getSettings } from '../services/api';
import { toPersianDigits } from '../utils/formatters';

export const getProductMaxStock = (product) => {
  if (!product) return 0;
  if (product.inStock === false) return 0;
  if (product.stock !== undefined && product.stock !== null) {
    return Math.max(0, Number(product.stock));
  }
  if (product.stockCount !== undefined && product.stockCount !== null) {
    return Math.max(0, Number(product.stockCount));
  }
  return Infinity;
};

const loadCart = () => {
  try {
    const saved = localStorage.getItem('beauty_cart');
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
};

const saveCart = (items) => {
  try {
    localStorage.setItem('beauty_cart', JSON.stringify(items));
  } catch (e) {}
};

export const useCartStore = create((set, get) => ({
  items: loadCart(),
  coupon: null,
  shippingFee: 160000,
  freeShippingThreshold: 1500000,

  fetchShippingConfig: async () => {
    try {
      const res = await getSettings();
      if (res?.settings) {
        const shippingFee = res.settings.shippingFee !== undefined ? Number(res.settings.shippingFee) : 160000;
        const freeShippingThreshold = res.settings.freeShippingThreshold !== undefined ? Number(res.settings.freeShippingThreshold) : 1500000;
        set({ shippingFee, freeShippingThreshold });
      }
    } catch (e) {
      console.warn('Could not fetch shipping configuration from settings API:', e);
    }
  },

  setShippingConfig: ({ shippingFee, freeShippingThreshold }) => {
    set((state) => ({
      shippingFee: shippingFee !== undefined ? Number(shippingFee) : state.shippingFee,
      freeShippingThreshold: freeShippingThreshold !== undefined ? Number(freeShippingThreshold) : state.freeShippingThreshold,
    }));
  },

  addToCart: (product, quantity = 1) => {
    if (!product || quantity <= 0) {
      return { success: false, message: 'اطلاعات کالا یا تعداد نامعتبر است.' };
    }

    const maxStock = getProductMaxStock(product);
    if (maxStock <= 0) {
      return { success: false, message: 'این محصول در حال حاضر ناموجود است و امکان سفارش آن وجود ندارد.' };
    }

    const items = get().items;
    const existingIndex = items.findIndex((item) => item.product._id === product._id);
    const currentQty = existingIndex > -1 ? items[existingIndex].quantity : 0;
    const newTotalQty = currentQty + quantity;

    if (currentQty >= maxStock) {
      return {
        success: false,
        message: `حداکثر موجودی این محصول در انبار (${toPersianDigits(maxStock)} عدد) در سبد خرید شما قرار دارد.`,
      };
    }

    let newItems = [...items];
    if (newTotalQty > maxStock) {
      if (existingIndex > -1) {
        newItems[existingIndex] = { ...newItems[existingIndex], quantity: maxStock, product };
      } else {
        newItems = [...items, { product, quantity: maxStock }];
      }
      saveCart(newItems);
      set({ items: newItems });
      return {
        success: true,
        capped: true,
        message: `تنها ${toPersianDigits(maxStock)} عدد از این کالا در انبار موجود است و به سبد خرید افزوده شد.`,
      };
    }

    if (existingIndex > -1) {
      newItems[existingIndex] = {
        ...newItems[existingIndex],
        quantity: newTotalQty,
        product,
      };
    } else {
      newItems = [...items, { product, quantity }];
    }

    saveCart(newItems);
    set({ items: newItems });
    return { success: true, message: 'کالا با موفقیت به سبد خرید افزوده شد.' };
  },

  addItem: (product, quantity = 1) => {
    return get().addToCart(product, quantity);
  },

  removeFromCart: (productId) => {
    const newItems = get().items.filter((item) => item.product._id !== productId);
    saveCart(newItems);
    set({ items: newItems });
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
      return { success: true };
    }

    const item = get().items.find((i) => i.product._id === productId);
    if (!item) return { success: false, message: 'کالا در سبد خرید یافت نشد.' };

    const maxStock = getProductMaxStock(item.product);
    if (maxStock <= 0) {
      get().removeFromCart(productId);
      return { success: false, message: 'این کالا ناموجود شد و از سبد خرید حذف گردید.' };
    }

    if (quantity > maxStock) {
      const newItems = get().items.map((i) =>
        i.product._id === productId ? { ...i, quantity: maxStock } : i
      );
      saveCart(newItems);
      set({ items: newItems });
      return {
        success: false,
        capped: true,
        message: `حداکثر موجودی این کالا در انبار ${toPersianDigits(maxStock)} عدد می‌باشد.`,
      };
    }

    const newItems = get().items.map((i) =>
      i.product._id === productId ? { ...i, quantity } : i
    );
    saveCart(newItems);
    set({ items: newItems });
    return { success: true };
  },

  clearCart: () => {
    saveCart([]);
    set({ items: [], coupon: null });
  },

  applyCoupon: (coupon) => {
    set({ coupon });
  },

  removeCoupon: () => {
    set({ coupon: null });
  },

  getTotalItems: () => {
    return get().items.reduce((total, item) => total + item.quantity, 0);
  },

  getSubtotal: () => {
    return get().items.reduce((total, item) => {
      const price = item.product.salePrice || item.product.price;
      return total + price * item.quantity;
    }, 0);
  },

  getDiscountAmount: () => {
    const subtotal = get().getSubtotal();
    const coupon = get().coupon;
    if (!coupon) return 0;
    if (coupon.percent) {
      const discount = (subtotal * coupon.percent) / 100;
      return coupon.maxDiscount ? Math.min(discount, coupon.maxDiscount) : discount;
    }
    if (coupon.fixed) {
      return coupon.fixed;
    }
    return 0;
  },

  getShippingFee: () => {
    const items = get().items;
    if (!items || items.length === 0) return 0;

    const subtotal = get().getSubtotal();
    const threshold = get().freeShippingThreshold ?? 1500000;
    const fee = get().shippingFee ?? 160000;

    if (threshold > 0 && subtotal >= threshold) return 0;
    if (get().coupon && (get().coupon.fixed === fee || get().coupon.freeShipping)) return 0;

    return Number(fee);
  },

  getFinalTotal: () => {
    return get().getSubtotal() - get().getDiscountAmount() + get().getShippingFee();
  },
}));
