import { create } from 'zustand';
import { authApi } from '../api/auth.js';

const TOKEN_KEY = 'ulasayim_token';

export const useAuthStore = create((set, get) => ({
  token:     localStorage.getItem(TOKEN_KEY) || null,
  user:      null,
  isLoading: false,
  error:     null,

  /** Kayıt ol ve otomatik giriş yap */
  register: async (email, password, lang = 'tr') => {
    set({ isLoading: true, error: null });
    try {
      const { token, user } = await authApi.register(email, password, lang);
      localStorage.setItem(TOKEN_KEY, token);
      set({ token, user, isLoading: false });
    } catch (err) {
      set({ error: err.message, isLoading: false });
    }
  },

  /** Giriş yap */
  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const { token, user } = await authApi.login(email, password);
      localStorage.setItem(TOKEN_KEY, token);
      set({ token, user, isLoading: false });
    } catch (err) {
      set({ error: err.message, isLoading: false });
    }
  },

  /** Token varsa sunucudan kullanıcı bilgilerini çek (sayfa yenileme sonrası) */
  fetchMe: async () => {
    if (!get().token) return;
    set({ isLoading: true });
    try {
      const { user } = await authApi.me();
      set({ user, isLoading: false });
    } catch {
      // Token geçersiz/süresi dolmuş — temizle
      localStorage.removeItem(TOKEN_KEY);
      set({ token: null, user: null, isLoading: false });
    }
  },

  /** Çıkış yap */
  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    set({ token: null, user: null, error: null });
  },

  /** Dil tercihini güncelle */
  updateLang: async (lang) => {
    try {
      const { user } = await authApi.updateLang(lang);
      set({ user });
    } catch (err) {
      set({ error: err.message });
    }
  },

  clearError: () => set({ error: null })
}));
