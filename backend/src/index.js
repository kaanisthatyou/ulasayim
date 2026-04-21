import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'url';

import authRouter        from './routes/auth.js';
import transitRouter     from './routes/transit.js';
import savedRoutesRouter from './routes/savedRoutes.js';
import routePlannerRouter from './routes/routePlanner.js';

const app = express();

// ─── Güvenlik Header'ları ─────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS ────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());

// ─── Rate Limiting ────────────────────────────────────────────────────────────
// Genel rate limiter kaldırıldı (harita polling'i engellediği için)

// Auth için katı: 10 istek / 15 dakika / IP (brute-force koruması)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' }
});



// ─── Routes ───────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

app.use('/api/auth',         authLimiter, authRouter);
app.use('/api/transit',      transitRouter);
app.use('/api/saved-routes', savedRoutesRouter);
app.use('/api/route',        routePlannerRouter);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 3005;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
}

export default app;
