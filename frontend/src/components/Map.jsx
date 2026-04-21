import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useMapStore } from '../store/mapStore.js';

// ─────────────────────────────────────────────────────────────────────────────
// Sadece otobüs — Kennedy Caddesi gerçek yol güzergahı
// Koordinatlar OSM'den alınarak yolun üzerinde, binalardan uzak seçildi.
// Rota sahil boyunca doğudan batıya ilerler (Kumkapı → Yenikapı)
// ─────────────────────────────────────────────────────────────────────────────
const BUS_ROUTE = [
  [28.9993, 41.0053],  // Kumkapı doğu başlangıcı (sahil yolu)
  [28.9960, 41.0043],
  [28.9925, 41.0034],
  [28.9893, 41.0026],
  [28.9860, 41.0021],
  [28.9825, 41.0017],
  [28.9795, 41.0015],
  [28.9763, 41.0014],
  [28.9730, 41.0015],
  [28.9698, 41.0017],
  [28.9665, 41.0020],
  [28.9633, 41.0023],
  [28.9600, 41.0026],
  [28.9568, 41.0029],  // Yenikapı yönü
];

const BUS_COLOR = '#007cff';

// ─── Yardımcı: Haversine segment uzunluğu (metre) ────────────────────────────
function segLen(p1, p2) {
  const R = 6371000;
  const dLat = (p2[1] - p1[1]) * Math.PI / 180;
  const dLon = (p2[0] - p1[0]) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(p1[1] * Math.PI / 180) * Math.cos(p2[1] * Math.PI / 180)
    * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Kümülatif mesafe dizisi — modül yüklenince bir kez hesaplanır
const BUS_LENS = (() => {
  const lens = [0];
  for (let i = 0; i < BUS_ROUTE.length - 1; i++)
    lens.push(lens[i] + segLen(BUS_ROUTE[i], BUS_ROUTE[i + 1]));
  return lens;
})();
const BUS_TOTAL = BUS_LENS[BUS_LENS.length - 1]; // ~3200 m

// Smooth bearing state
let smoothBearing = 0;

/**
 * İki açı arasında en kısa yönde lerp — ani ±180° dönüşleri önler
 */
function lerpAngle(a, b, t) {
  const diff = ((b - a + 540) % 360) - 180;
  return a + diff * t;
}

/**
 * Otobüs pozisyonunu hesapla:
 * - Gerçek mesafeye göre konum (Haversine)
 * - Smoothstep ease-in/out her segmentte
 * - Trafik hız dalgalanması (sinüsoidal)
 * - Yumuşak bearing geçişi (lerp)
 * - BOUNCE YOK — artık zıplamıyor
 */
function getBusPos(t, dt = 16) {
  // Trafik simülasyonu: ~7–11 m/s (25–40 km/h kentsel otobüs hızı)
  const speedFactor = 0.85 + 0.3 * (0.5 + 0.5 * Math.sin(t / 5000));
  const traveled = ((t / 1000) * 9 * speedFactor) % BUS_TOTAL;

  // Hangi segmentteyiz?
  let seg = 0;
  for (let i = 0; i < BUS_LENS.length - 1; i++) {
    if (traveled >= BUS_LENS[i] && traveled < BUS_LENS[i + 1]) { seg = i; break; }
  }

  const sLen = BUS_LENS[seg + 1] - BUS_LENS[seg];
  const rawFrac = sLen > 0 ? (traveled - BUS_LENS[seg]) / sLen : 0;

  // Smoothstep: 3t²-2t³  → segment başı/sonu doğal yavaşlama
  const frac = rawFrac * rawFrac * (3 - 2 * rawFrac);

  const [x1, y1] = BUS_ROUTE[seg];
  const [x2, y2] = BUS_ROUTE[seg + 1] ?? BUS_ROUTE[seg];

  const rawBearing = Math.atan2(x2 - x1, y2 - y1) * (180 / Math.PI);

  // Bearing lerp — virajlarda yumuşak dönüş (otobüs aniden dönmez)
  const lerpT = Math.min(1, 0.10 + dt / 200);
  smoothBearing = lerpAngle(smoothBearing, rawBearing, lerpT);

  return {
    lon: x1 + (x2 - x1) * frac,
    lat: y1 + (y2 - y1) * frac,
    bearingRad: smoothBearing * Math.PI / 180,
  };
}

// ─── Otobüs modeli tanımı ─────────────────────────────────────────────────────
// BUS_ALTITUDE: Otobüs altını yolun yüzeyine oturtmak için metre cinsinden yükseklik.
// Kennedy Caddesi deniz seviyesine ~2 m yakın; otobüs merkezi ~1.7 m yukarıda.
const BUS_SCALE    = 150;
const BUS_ALTITUDE = 1.7; // metre — araç altı yolun üstünde kalır

// ─────────────────────────────────────────────────────────────────────────────
export default function TransitMap() {
  const mapContainer = useRef(null);
  const mapRef       = useRef(null);
  const layerRef     = useRef(null);
  const rafRef       = useRef(null);
  const startTs      = useRef(Date.now());
  const lastRenderTs = useRef(Date.now());
  const selectedRouteData    = useMapStore(s => s.selectedRouteData);
  const setSelectedRouteData = useMapStore(s => s.setSelectedRouteData);

  useEffect(() => {
    if (mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      // Haritayı Kennedy Caddesi üzerine ortala
      center: [28.9780, 41.0020],
      zoom: 15,
      pitch: 52,
      bearing: -8,
      antialias: true,
    });
    mapRef.current = map;

    map.on('load', () => {
      // ── Stil ayarları ─────────────────────────────────────────────────────
      for (const layer of (map.getStyle().layers || [])) {
        try {
          if (layer.type === 'symbol' && (layer.id.includes('poi') || layer.id.includes('place')))
            map.setLayoutProperty(layer.id, 'visibility', 'none');
          if (layer.type === 'fill' && layer.id.includes('water'))
            map.setPaintProperty(layer.id, 'fill-color', '#0a1628');
          if (layer.type === 'line' && layer.id.includes('road'))
            map.setPaintProperty(layer.id, 'line-color',
              (layer.id.includes('highway') || layer.id.includes('major')) ? '#3a4a60' : '#1e2a3a');
        } catch (_) {}
      }

      // ── 3B binalar ────────────────────────────────────────────────────────
      ['building', 'building-top'].forEach(id => {
        try { if (map.getLayer(id)) map.removeLayer(id); } catch (_) {}
      });
      map.addLayer({
        id: '3d-buildings', source: 'carto', 'source-layer': 'building',
        type: 'fill-extrusion', minzoom: 13,
        paint: {
          'fill-extrusion-color': '#1a2233',
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14, 0, 14.05,
            ['coalesce', ['get', 'render_height'], ['get', 'height'], 12]],
          'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 14, 0, 14.05,
            ['coalesce', ['get', 'render_min_height'], ['get', 'min_height'], 0]],
          'fill-extrusion-opacity': 0.9,
        }
      });

      // ── Otobüs rotası çizgisi ──────────────────────────────────────────────
      map.addSource('bus-route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: BUS_ROUTE }
        }
      });
      // Parlak glow efekti
      map.addLayer({
        id: 'bus-route-glow', type: 'line', source: 'bus-route',
        paint: { 'line-color': BUS_COLOR, 'line-width': 14, 'line-opacity': 0.10, 'line-blur': 8 }
      });
      // İnce merkez çizgi
      map.addLayer({
        id: 'bus-route-line', type: 'line', source: 'bus-route',
        paint: { 'line-color': BUS_COLOR, 'line-width': 2.5, 'line-opacity': 0.90 }
      });

      // ── GeoJSON fallback nokta (model yüklenene kadar) ────────────────────
      map.addSource('bus-dot-src', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'bus-dot-halo', type: 'circle', source: 'bus-dot-src',
        paint: { 'circle-radius': 22, 'circle-opacity': 0.18, 'circle-blur': 1, 'circle-color': BUS_COLOR }
      });
      map.addLayer({
        id: 'bus-dot', type: 'circle', source: 'bus-dot-src',
        paint: {
          'circle-radius': 7, 'circle-stroke-width': 2,
          'circle-stroke-color': '#fff', 'circle-opacity': 0.95, 'circle-color': BUS_COLOR
        }
      });

      // ══════════════════════════════════════════════════════════════════════
      // 3B Özel Katman — yalnızca otobüs modeli
      // ══════════════════════════════════════════════════════════════════════
      const customLayer = {
        id: '3d-bus',
        type: 'custom',
        renderingMode: '3d',

        onAdd(m, gl) {
          this.map    = m;
          this.camera = new THREE.Camera();
          this.renderer = new THREE.WebGLRenderer({
            canvas: m.getCanvas(),
            context: gl,
            antialias: true,
          });
          this.renderer.autoClear = false;
          this.scene  = new THREE.Scene();
          this.loaded = false;

          // Aydınlatma
          const dl1 = new THREE.DirectionalLight(0xffffff, 5);
          dl1.position.set(1, -1, 2).normalize();
          this.scene.add(dl1);
          const dl2 = new THREE.DirectionalLight(0xffffff, 3);
          dl2.position.set(-1, 1, 1).normalize();
          this.scene.add(dl2);
          this.scene.add(new THREE.AmbientLight(0xffffff, 3));

          // Otobüs modelini yükle
          const loader = new GLTFLoader();
          loader.load(
            '/models/bus.glb',
            (gltf) => {
              this.scene.add(gltf.scene);
              this.loaded = true;
            },
            undefined,
            (err) => console.error('❌ Bus model yüklenemedi:', err)
          );

          layerRef.current = this;
        },

        render(gl, matrix) {
          if (!this.loaded) return;

          const now = Date.now();
          const t   = now - startTs.current;
          const dt  = Math.min(now - lastRenderTs.current, 100); // max 100ms cap
          lastRenderTs.current = now;

          const pos  = getBusPos(t, dt);

          // Altitude: otobüsü yolun yüzeyine oturtur
          const merc = maplibregl.MercatorCoordinate.fromLngLat(
            { lng: pos.lon, lat: pos.lat },
            BUS_ALTITUDE
          );

          const meterScale = merc.meterInMercatorCoordinateUnits();
          const sc         = BUS_SCALE * meterScale;

          // Rotasyonlar:
          // 1. rotX: GLTF Y-up → MapLibre Z-up (modeli dik tut)
          // 2. rotZ: Yolun yönüne döndür (bearing) + 90° model offset
          const rotX = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(1, 0, 0), Math.PI / 2);
          // offset = 0: model +X ekseni yol yönünü gösteriyor (GLTF forward = +X)
          const rotZ = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(0, 0, 1), pos.bearingRad);

          // T · S · Rz · Rx
          const modelMatrix = new THREE.Matrix4()
            .makeTranslation(merc.x, merc.y, merc.z)
            .scale(new THREE.Vector3(sc, -sc, sc))  // -Y: winding order düzeltme
            .multiply(rotZ)
            .multiply(rotX);

          const vpMatrix = new THREE.Matrix4().fromArray(matrix);
          this.camera.projectionMatrix = vpMatrix.clone().multiply(modelMatrix);

          this.renderer.resetState();
          this.renderer.render(this.scene, this.camera);
          this.map.triggerRepaint();
        }
      };

      map.addLayer(customLayer);

      // ── Fallback dot animasyon döngüsü ───────────────────────────────────
      const tick = () => {
        const t = Date.now() - startTs.current;
        if (map.getSource('bus-dot-src')) {
          const p = getBusPos(t, 16);
          map.getSource('bus-dot-src').setData({
            type: 'FeatureCollection',
            features: [{
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
              properties: {}
            }]
          });
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    });

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
      layerRef.current = null;
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#0a1628' }}>
      <div ref={mapContainer} style={{ position: 'absolute', inset: 0 }} />

      {/* Legend */}
      <div style={{
        position: 'absolute', top: 24, left: 24, zIndex: 10, width: 260,
        background: 'rgba(10,22,40,0.82)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
        border: '1px solid rgba(0,124,255,0.18)', borderRadius: 20, padding: '20px 22px', color: '#fff',
        boxShadow: '0 20px 60px rgba(0,0,0,0.6)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#00e676', boxShadow: '0 0 8px #00e676', flexShrink: 0 }} />
          <span style={{ fontWeight: 700, fontSize: 15, letterSpacing: 0.4 }}>Ulaşayım — Demo</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: BUS_COLOR, boxShadow: `0 0 7px ${BUS_COLOR}`, flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: '#c9d1d9' }}>🚌 Otobüs — Kennedy Cad.</span>
        </div>
        <p style={{ margin: '14px 0 0', fontSize: 11, color: '#58a6ff', opacity: 0.75 }}>
          3B otobüs gerçek yolda ilerliyor
        </p>
      </div>

      {/* Route info panel */}
      {selectedRouteData && (
        <div style={{
          position: 'absolute', top: 24, right: 24, zIndex: 10, width: 320,
          background: 'rgba(10,22,40,0.88)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(88,166,255,0.3)', borderRadius: 20, padding: '20px 22px', color: '#fff',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 18 }}>🤖</span>
              <span style={{ fontWeight: 700, fontSize: 15, color: '#58a6ff' }}>Yapay Zeka Rotası</span>
            </div>
            <button onClick={() => setSelectedRouteData(null)}
              style={{ background: 'transparent', border: 'none', color: '#8b949e', cursor: 'pointer', fontSize: 16 }}>✕</button>
          </div>
          <div style={{ fontSize: 13, color: '#c9d1d9', lineHeight: 1.5, marginBottom: 16 }}>
            {selectedRouteData.summary}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {selectedRouteData.steps?.map((step, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                  background: BUS_COLOR,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14
                }}>
                  {step.mode === 'walk' ? '🚶' : '🚌'}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{step.instruction}</div>
                  <div style={{ fontSize: 11, color: '#8b949e', marginTop: 2 }}>
                    {step.duration} dk {step.line ? `• Hat: ${step.line}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div id="err-panel" style={{
        position: 'absolute', bottom: 20, left: 20, zIndex: 1000, display: 'none',
        background: 'rgba(220,38,38,0.9)', color: '#fff', padding: '10px 14px',
        borderRadius: 10, maxWidth: 380, fontSize: 11, wordBreak: 'break-all'
      }} />
    </div>
  );
}

if (typeof window !== 'undefined') {
  window.onerror = (msg) => {
    const el = document.getElementById('err-panel');
    if (el) { el.style.display = 'block'; el.textContent += msg + '\n'; }
  };
}
