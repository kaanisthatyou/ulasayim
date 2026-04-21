import { api } from './client.js';

export const authApi = {
  /** Yeni kullanıcı kaydı. Başarılı olursa { token, user } döner. */
  register: (email, password, lang = 'tr') =>
    api.post('/api/auth/register', { email, password, lang }),

  /** Giriş. Başarılı olursa { token, user } döner. */
  login: (email, password) =>
    api.post('/api/auth/login', { email, password }),

  /** Mevcut oturumun kullanıcı bilgilerini getirir (Bearer token gerekli). */
  me: () =>
    api.get('/api/auth/me'),

  /** Kullanıcının dil tercihini günceller. */
  updateLang: (lang) =>
    api.patch('/api/auth/me', { lang })
};
