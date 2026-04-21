import { Router } from 'express';
import {
  getIettLiveLocations,
  getIettLines,
  getIettStops,
  getIettDepartures,
  getIzmirData
} from '../services/transitApiService.js';

const router = Router();

// ─── Simulated vehicle data (MVP showcase) ───────────────────────────────────
const routes = {
  bus:      [[28.987557,41.010887],[28.985586,41.006320],[28.981264,41.002973],[28.979365,41.002193],[28.971752,41.002063],[28.968198,41.002833],[28.956339,41.003785]],
  metro:    [[28.976408,41.008053],[28.974183,41.008443],[28.970967,41.008817],[28.967355,41.009270],[28.963611,41.009887],[28.957963,41.010443],[28.954000,41.010800]],
  metrobus: [[28.956338,41.017442],[28.955747,41.016820],[28.956091,41.016623],[28.954162,41.014439],[28.953237,41.013072],[28.953408,41.006556],[28.951953,41.006453]],
  taxi:     [[28.975000,41.016800],[28.973000,41.017200],[28.970500,41.017500],[28.968000,41.017900],[28.965000,41.018500],[28.961000,41.019500],[28.958000,41.020500]]
};

const simulatedVehicles = [
  { id: 'bus-1',      type: 'bus',      path: routes.bus,      segment: 0, progress: 0, speed: 0.04 },
  { id: 'metro-1',    type: 'metro',    path: routes.metro,    segment: 0, progress: 0, speed: 0.03 },
  { id: 'metrobus-1', type: 'metrobus', path: routes.metrobus, segment: 0, progress: 0, speed: 0.05 },
  { id: 'taxi-1',     type: 'taxi',     path: routes.taxi,     segment: 0, progress: 0, speed: 0.06 }
];

function getSimulatedData() {
  const now = Date.now();
  return simulatedVehicles.map(v => {
    // Determine progress based on time (speed is units per millisecond)
    // Adjust speed modifier here: smaller modifier = slower movement
    const timeProgress = (now % 20000) / 20000; // 0 to 1 over 20 seconds
    const totalSegments = v.path.length - 1;
    
    // speed attribute can modify how fast it goes relative to base 20s
    // For simplicity, let's just make them move based on time:
    const scaledProgress = (now * v.speed / 1000) % totalSegments;
    const currentSegment = Math.floor(scaledProgress);
    const fraction = scaledProgress - currentSegment;
    
    const p1 = v.path[currentSegment];
    const p2 = v.path[currentSegment + 1];
    
    const lon = p1[0] + (p2[0] - p1[0]) * fraction;
    const lat = p1[1] + (p2[1] - p1[1]) * fraction;
    const bearing = Math.atan2(p2[0] - p1[0], p2[1] - p1[1]) * 180 / Math.PI;
    
    return { id: v.id, type: v.type, lon, lat, bearing };
  });
}

// GET /api/transit/live-buses  (simulator)
router.get('/live-buses', (_req, res) => {
  res.json({ source: 'SIMULATOR', data: getSimulatedData() });
});

// GET /api/transit/routes  (simulator route geometries)
router.get('/routes', (_req, res) => {
  res.json(routes);
});

// ─── IETT (İstanbul) real API endpoints ──────────────────────────────────────

// GET /api/transit/iett/live-locations
router.get('/iett/live-locations', async (_req, res) => {
  try {
    const data = await getIettLiveLocations();
    if (data === null) return res.status(502).json({ error: 'IETT API returned no data' });
    return res.json({ source: 'IETT', data });
  } catch (err) {
    console.error('IETT live-locations error:', err);
    return res.status(502).json({ error: 'IETT API unavailable', details: err.message });
  }
});

// GET /api/transit/iett/lines?hat=HATNO
router.get('/iett/lines', async (req, res) => {
  const { hat = '' } = req.query;
  try {
    const data = await getIettLines(hat);
    if (data === null) return res.status(502).json({ error: 'IETT API returned no data' });
    return res.json({ source: 'IETT', data });
  } catch (err) {
    console.error('IETT lines error:', err);
    return res.status(502).json({ error: 'IETT API unavailable', details: err.message });
  }
});

// GET /api/transit/iett/stops?hat=HATNO
router.get('/iett/stops', async (req, res) => {
  const { hat = '' } = req.query;
  try {
    const data = await getIettStops(hat);
    if (data === null) return res.status(502).json({ error: 'IETT API returned no data' });
    return res.json({ source: 'IETT', data });
  } catch (err) {
    console.error('IETT stops error:', err);
    return res.status(502).json({ error: 'IETT API unavailable', details: err.message });
  }
});

// GET /api/transit/iett/departures?hat=HATNO
router.get('/iett/departures', async (req, res) => {
  const { hat = '' } = req.query;
  try {
    const data = await getIettDepartures(hat);
    if (data === null) return res.status(502).json({ error: 'IETT API returned no data' });
    return res.json({ source: 'IETT', data });
  } catch (err) {
    console.error('IETT departures error:', err);
    return res.status(502).json({ error: 'IETT API unavailable', details: err.message });
  }
});

// ─── İzmir ESHOT real API endpoints ──────────────────────────────────────────
// :resource → announcements | lines | stops | departures
// GET /api/transit/izmir/:resource?limit=100&filters={}
router.get('/izmir/:resource', async (req, res) => {
  const { resource } = req.params;
  const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500); // max 500
  let filters = {};
  if (req.query.filters) {
    try {
      filters = JSON.parse(req.query.filters);
    } catch {
      return res.status(400).json({ error: 'filters must be valid JSON' });
    }
  }
  try {
    const data = await getIzmirData(resource, limit, filters);
    return res.json({ source: 'IZMIR_ESHOT', data });
  } catch (err) {
    console.error('Izmir API error:', err);
    const status = err.message.startsWith('Invalid') ? 400 : 502;
    return res.status(status).json({ error: err.message });
  }
});

export default router;
