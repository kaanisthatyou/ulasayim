import { api } from './client.js';

export const transitApi = {
  /** Simülatörden canlı araç pozisyonları */
  liveBuses: () =>
    api.get('/api/transit/live-buses'),

  /** Simülatör rota geometrisi (bus, metro, metrobus, taxi) */
  routes: () =>
    api.get('/api/transit/routes'),

  // ─── IETT (İstanbul) ──────────────────────────────────────────────────────

  /** Tüm filo araçlarının gerçek anlık konumları */
  iettLiveLocations: () =>
    api.get('/api/transit/iett/live-locations'),

  /** Hat listesi. hat parametresi opsiyonel (boşsa tüm hatlar). */
  iettLines: (hat = '') =>
    api.get(`/api/transit/iett/lines?hat=${encodeURIComponent(hat)}`),

  /** Bir hatta ait duraklar. */
  iettStops: (hat = '') =>
    api.get(`/api/transit/iett/stops?hat=${encodeURIComponent(hat)}`),

  // ─── İzmir ESHOT ──────────────────────────────────────────────────────────

  /**
   * @param {'announcements'|'lines'|'stops'|'departures'} resource
   * @param {number} limit max 500
   * @param {object} filters CKAN filters objesi
   */
  izmirResource: (resource, limit = 100, filters = {}) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (Object.keys(filters).length) {
      params.set('filters', JSON.stringify(filters));
    }
    return api.get(`/api/transit/izmir/${resource}?${params}`);
  }
};
