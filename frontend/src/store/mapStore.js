import { create } from 'zustand';

export const useMapStore = create((set) => ({
  /** Canlı araç pozisyonları (simülatör veya IETT) */
  liveBuses:  [],
  /** Rota geometrileri { bus, metro, metrobus, taxi } */
  routes:     {},
  /** Harita hazır mı (map.on('load') tetiklendi mi) */
  isMapReady: false,
  /** Seçili araç ID'si (panel açmak için) */
  selectedVehicleId: null,
  /** AI tarafından oluşturulmuş seçili rota */
  selectedRouteData: null,

  setLiveBuses:       (liveBuses)        => set({ liveBuses }),
  setRoutes:          (routes)           => set({ routes }),
  setMapReady:        (isMapReady)       => set({ isMapReady }),
  setSelectedVehicle: (selectedVehicleId) => set({ selectedVehicleId }),
  setSelectedRouteData: (routeData)      => set({ selectedRouteData: routeData })
}));
