import { create } from 'zustand';

const storedToken = localStorage.getItem('beauty_token') || null;
let storedUser = null;
try {
  const u = localStorage.getItem('beauty_user');
  if (u) storedUser = JSON.parse(u);
} catch (e) {
  storedUser = null;
}

export const useAuthStore = create((set, get) => ({
  token: storedToken,
  user: storedUser,
  isAuthenticated: !!storedToken,
  isAdmin: storedUser?.role === 'admin',

  setAuth: (user, token) => {
    localStorage.setItem('beauty_token', token);
    localStorage.setItem('beauty_user', JSON.stringify(user));
    set({
      token,
      user,
      isAuthenticated: true,
      isAdmin: user?.role === 'admin',
    });
  },

  updateUser: (updatedUser) => {
    const currentUser = get().user || {};
    const newUser = { ...currentUser, ...updatedUser };
    localStorage.setItem('beauty_user', JSON.stringify(newUser));
    set({
      user: newUser,
      isAdmin: newUser?.role === 'admin',
    });
  },

  logout: () => {
    localStorage.removeItem('beauty_token');
    localStorage.removeItem('beauty_user');
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      isAdmin: false,
    });
  },
}));