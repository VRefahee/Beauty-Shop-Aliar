import { create } from 'zustand';

const loadWishlist = () => {
  try {
    const saved = localStorage.getItem('beauty_wishlist');
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
};

const saveWishlist = (items) => {
  try {
    localStorage.setItem('beauty_wishlist', JSON.stringify(items));
  } catch (e) {}
};

export const useWishlistStore = create((set, get) => ({
  wishlist: loadWishlist(),

  toggleWishlist: (product) => {
    const list = get().wishlist;
    const exists = list.some((item) => item._id === product._id);
    let newList;
    if (exists) {
      newList = list.filter((item) => item._id !== product._id);
    } else {
      newList = [...list, product];
    }
    saveWishlist(newList);
    set({ wishlist: newList });
  },

  isInWishlist: (productId) => {
    return get().wishlist.some((item) => item._id === productId);
  },
}));
