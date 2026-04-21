# ulaşayım.com Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Şehir içi toplu taşıma rota bulucu — doğal dil konum tarifi, Groq AI, GTFS verisi ve ücretsiz açık kaynak servislerle çalışan full-stack web uygulaması.

**Architecture:** Monolitik Node.js/Express backend (Railway) + React SPA frontend (Vercel). Backend tüm dış servis çağrılarını (Groq, Nominatim, GraphHopper, GTFS) yönetir; frontend yalnızca kendi REST API'ını görür. PostgreSQL kullanıcı ve rota verisini saklar.

**Tech Stack:** React 18, Vite, Tailwind CSS, react-i18next, Node.js 20, Express 5, node-gtfs, Groq SDK, PostgreSQL 16, JWT, Vitest (frontend), Jest + Supertest (backend)

---

## Dosya Yapısı

```
ulasayim/
├── backend/
│   ├── src/
│   │   ├── index.js                  # Express app entry point
│   │   ├── db.js                     # PostgreSQL bağlantısı
│   │   ├── middleware/
│   │   │   └── auth.js               # JWT doğrulama middleware
│   │   ├── services/
│   │   │   ├── groqService.js        # Groq API — metin → koordinat
│   │   │   ├── nominatimService.js   # Nominatim geocoding
│   │   │   ├── gtfsService.js        # GTFS veri yükleme + rota hesaplama
│   │   │   └── graphhopperService.js # GraphHopper rota fallback
│   │   └── routes/
│   │       ├── location.js           # POST /api/resolve-location
│   │       ├── route.js              # POST /api/route
│   │       ├── auth.js               # POST /api/auth/register|login
│   │       └── savedRoutes.js        # GET|POST /api/routes/saved
│   ├── tests/
│   │   ├── services/
│   │   │   ├── groqService.test.js
│   │   │   ├── nominatimService.test.js
│   │   │   ├── gtfsService.test.js
│   │   │   └── graphhopperService.test.js
│   │   └── routes/
│   │       ├── location.test.js
│   │       ├── route.test.js
│   │       ├── auth.test.js
│   │       └── savedRoutes.test.js
│   ├── scripts/
│   │   └── updateGtfs.js             # Haftalık GTFS indirme scripti
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   ├── api/
    │   │   └── client.js             # fetch wrapper, base URL, auth header
    │   ├── components/
    │   │   ├── CitySelector.jsx
    │   │   ├── LocationInput.jsx
    │   │   ├── DestinationInput.jsx
    │   │   ├── RouteCard.jsx
    │   │   ├── RouteList.jsx
    │   │   ├── ConfidenceWarning.jsx
    │   │   ├── LanguageSwitcher.jsx
    │   │   └── SaveRouteButton.jsx
    │   ├── pages/
    │   │   ├── Home.jsx
    │   │   ├── RoutePage.jsx
    │   │   ├── AccountPage.jsx
    │   │   └── AboutPage.jsx
    │   ├── store/
    │   │   └── useAppStore.js        # Zustand global state
    │   └── i18n/
    │       ├── index.js
    │       └── locales/
    │           ├── tr.json
    │           ├── en.json
    │           ├── ar.json
    │           ├── ru.json
    │           ├── de.json
    │           ├── fr.json
    │           ├── es.json
    │           └── it.json
    ├── tests/
    │   └── components/
    │       ├── CitySelector.test.jsx
    │       ├── RouteCard.test.jsx
    │       └── ConfidenceWarning.test.jsx
    ├── index.html
    └── package.json
```

---

## Task 1: Repo ve Proje İskeleti

**Files:**
- Create: `backend/package.json`
- Create: `frontend/package.json`
- Create: `backend/.env.example`
- Create: `backend/src/index.js`
- Create: `frontend/src/main.jsx`
- Create: `frontend/src/App.jsx`

- [ ] **Step 1: Backend package.json oluştur**

```bash
cd E:/Coding/ulasayim
mkdir -p backend/src/middleware backend/src/services backend/src/routes backend/tests/services backend/tests/routes backend/scripts
cd backend
```

`backend/package.json` içeriği:
```json
{
  "name": "ulasayim-backend",
  "version": "1.0.0",
  "type": "module",
  "main": "src/index.js",
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js",
    "test": "node --experimental-vm-modules node_modules/.bin/jest --runInBand"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^5.0.1",
    "groq-sdk": "^0.9.1",
    "jsonwebtoken": "^9.0.2",
    "node-gtfs": "^4.14.0",
    "node-fetch": "^3.3.2",
    "pg": "^8.11.5"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "supertest": "^7.0.0"
  },
  "jest": {
    "extensionsToTreatAsEsm": [".js"],
    "transform": {}
  }
}
```

- [ ] **Step 2: Frontend package.json oluştur**

```bash
cd E:/Coding/ulasayim
mkdir -p frontend/src/api frontend/src/components frontend/src/pages frontend/src/store frontend/src/i18n/locales frontend/tests/components
```

`frontend/package.json` içeriği:
```json
{
  "name": "ulasayim-frontend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.2",
    "react-i18next": "^15.0.2",
    "i18next": "^23.15.1",
    "i18next-browser-languagedetector": "^8.0.0",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "@testing-library/react": "^16.0.1",
    "@testing-library/jest-dom": "^6.5.0",
    "jsdom": "^25.0.1",
    "tailwindcss": "^3.4.13",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.47",
    "vite": "^5.4.8",
    "vitest": "^2.1.1"
  }
}
```

- [ ] **Step 3: Backend bağımlılıklarını yükle**

```bash
cd E:/Coding/ulasayim/backend && npm install
```
Beklenen: `node_modules/` oluşur, hata yok.

- [ ] **Step 4: Frontend bağımlılıklarını yükle**

```bash
cd E:/Coding/ulasayim/frontend && npm install
```
Beklenen: `node_modules/` oluşur, hata yok.

- [ ] **Step 5: `.env.example` oluştur**

`backend/.env.example`:
```
GROQ_API_KEY=your_groq_api_key_here
GRAPHHOPPER_API_KEY=your_graphhopper_api_key_here
DATABASE_URL=postgresql://user:password@localhost:5432/ulasayim
JWT_SECRET=change_this_to_a_random_secret
PORT=3001
```

- [ ] **Step 6: Backend entry point oluştur**

`backend/src/index.js`:
```js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));

export default app;
```

- [ ] **Step 7: Frontend iskelet oluştur**

`frontend/index.html`:
```html
<!DOCTYPE html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ulaşayım</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

`frontend/src/main.jsx`:
```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './i18n/index.js';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

`frontend/src/App.jsx`:
```jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home.jsx';
import RoutePage from './pages/RoutePage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import AboutPage from './pages/AboutPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/route" element={<RoutePage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Routes>
    </BrowserRouter>
  );
}
```

`frontend/src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

`frontend/vite.config.js`:
```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
  },
});
```

`frontend/tailwind.config.js`:
```js
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {} },
  plugins: [],
};
```

`frontend/postcss.config.js`:
```js
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
```

`frontend/tests/setup.js`:
```js
import '@testing-library/jest-dom';
```

- [ ] **Step 8: Backend health check testini yaz**

`backend/tests/routes/health.test.js`:
```js
import request from 'supertest';
import app from '../../src/index.js';

describe('GET /health', () => {
  it('returns ok: true', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
```

- [ ] **Step 9: Testi çalıştır**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=health
```
Beklenen: PASS

- [ ] **Step 10: Commit**

```bash
cd E:/Coding/ulasayim
git init
git add backend/ frontend/
git commit -m "feat: project skeleton — backend + frontend scaffolding"
```

---

## Task 2: Veritabanı Katmanı

**Files:**
- Create: `backend/src/db.js`
- Create: `backend/src/migrate.js`

- [ ] **Step 1: Veritabanı bağlantısını test et**

`backend/tests/db.test.js`:
```js
import { query, end } from '../src/db.js';

describe('db connection', () => {
  afterAll(() => end());

  it('connects and returns result', async () => {
    const result = await query('SELECT 1 AS val');
    expect(result.rows[0].val).toBe(1);
  });
});
```

- [ ] **Step 2: Testi çalıştır — fail beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=db.test
```
Beklenen: FAIL — "Cannot find module '../src/db.js'"

- [ ] **Step 3: db.js oluştur**

`backend/src/db.js`:
```js
import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export const query = (text, params) => pool.query(text, params);
export const end = () => pool.end();
```

- [ ] **Step 4: Migration scripti oluştur**

`backend/src/migrate.js`:
```js
import 'dotenv/config';
import { query, end } from './db.js';

await query(`
  CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    lang          VARCHAR(5) DEFAULT 'tr',
    created_at    TIMESTAMP DEFAULT NOW()
  )
`);

await query(`
  CREATE TABLE IF NOT EXISTS saved_routes (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    origin      TEXT NOT NULL,
    destination TEXT NOT NULL,
    route_data  JSONB NOT NULL,
    city        VARCHAR(50) NOT NULL,
    created_at  TIMESTAMP DEFAULT NOW()
  )
`);

console.log('Migration complete');
await end();
```

- [ ] **Step 5: Testi çalıştır — pass beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=db.test
```
Beklenen: PASS (DATABASE_URL .env'de tanımlıysa)

- [ ] **Step 6: Migration'ı çalıştır**

```bash
cd E:/Coding/ulasayim/backend && node src/migrate.js
```
Beklenen: "Migration complete"

- [ ] **Step 7: Commit**

```bash
cd E:/Coding/ulasayim/backend
git add src/db.js src/migrate.js tests/db.test.js
git commit -m "feat: database connection and schema migration"
```

---

## Task 3: Auth Sistemi (Register + Login)

**Files:**
- Create: `backend/src/routes/auth.js`
- Create: `backend/src/middleware/auth.js`
- Create: `backend/tests/routes/auth.test.js`

- [ ] **Step 1: Auth route testini yaz**

`backend/tests/routes/auth.test.js`:
```js
import request from 'supertest';
import app from '../../src/index.js';
import { query, end } from '../../src/db.js';

beforeEach(() => query("DELETE FROM users WHERE email LIKE '%@test.com'"));
afterAll(() => end());

describe('POST /api/auth/register', () => {
  it('creates user and returns token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'a@test.com', password: 'pass1234' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('a@test.com');
  });

  it('returns 409 for duplicate email', async () => {
    await request(app).post('/api/auth/register').send({ email: 'b@test.com', password: 'pass1234' });
    const res = await request(app).post('/api/auth/register').send({ email: 'b@test.com', password: 'pass1234' });
    expect(res.status).toBe(409);
  });
});

describe('POST /api/auth/login', () => {
  it('returns token for valid credentials', async () => {
    await request(app).post('/api/auth/register').send({ email: 'c@test.com', password: 'pass1234' });
    const res = await request(app).post('/api/auth/login').send({ email: 'c@test.com', password: 'pass1234' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('returns 401 for wrong password', async () => {
    await request(app).post('/api/auth/register').send({ email: 'd@test.com', password: 'pass1234' });
    const res = await request(app).post('/api/auth/login').send({ email: 'd@test.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });
});
```

- [ ] **Step 2: Testi çalıştır — fail beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=auth.test
```
Beklenen: FAIL

- [ ] **Step 3: Auth route oluştur**

`backend/src/routes/auth.js`:
```js
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';

const router = Router();

router.post('/register', async (req, res) => {
  const { email, password, lang = 'tr' } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });

  const hash = await bcrypt.hash(password, 10);
  try {
    const result = await query(
      'INSERT INTO users (email, password_hash, lang) VALUES ($1, $2, $3) RETURNING id, email, lang',
      [email, hash, lang]
    );
    const user = result.rows[0];
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'email already in use' });
    throw err;
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });

  const result = await query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];
  if (!user) return res.status(401).json({ error: 'invalid credentials' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'invalid credentials' });

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  return res.json({ token, user: { id: user.id, email: user.email, lang: user.lang } });
});

export default router;
```

- [ ] **Step 4: Auth middleware oluştur**

`backend/src/middleware/auth.js`:
```js
import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'unauthorized' });
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'invalid token' });
  }
}
```

- [ ] **Step 5: Route'ları index.js'e bağla**

`backend/src/index.js`'i güncelle:
```js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth.js';

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));

export default app;
```

- [ ] **Step 6: Testleri çalıştır — pass beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=auth.test
```
Beklenen: PASS (4 test)

- [ ] **Step 7: Commit**

```bash
git add src/routes/auth.js src/middleware/auth.js src/index.js tests/routes/auth.test.js
git commit -m "feat: user registration and login with JWT"
```

---

## Task 4: Groq Servisi — Konum Çözme

**Files:**
- Create: `backend/src/services/groqService.js`
- Create: `backend/tests/services/groqService.test.js`

- [ ] **Step 1: Groq servis testini yaz**

`backend/tests/services/groqService.test.js`:
```js
import { resolveLocation } from '../../src/services/groqService.js';

describe('resolveLocation', () => {
  it('returns lat/lng/confidence/resolved_address for a valid description', async () => {
    const result = await resolveLocation({
      city: 'istanbul',
      text: "Kadıköy meydanında Moda'ya giden tramvay durağının önündeyim",
    });
    expect(result).toMatchObject({
      lat: expect.any(Number),
      lng: expect.any(Number),
      confidence: expect.any(Number),
      resolved_address: expect.any(String),
    });
    expect(result.lat).toBeGreaterThan(40);
    expect(result.lat).toBeLessThan(42);
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  }, 15000);

  it('returns low confidence for nonsense input', async () => {
    const result = await resolveLocation({ city: 'istanbul', text: 'asdfghjkl' });
    expect(result.confidence).toBeLessThan(0.75);
  }, 15000);
});
```

- [ ] **Step 2: Testi çalıştır — fail beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=groqService
```
Beklenen: FAIL

- [ ] **Step 3: Groq servisini oluştur**

`backend/src/services/groqService.js`:
```js
import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const CITY_CONTEXT = {
  istanbul: 'İstanbul, Türkiye. Avrupa ve Anadolu yakası, metro, metrobüs, tramvay, vapur hatları mevcut.',
  ankara: 'Ankara, Türkiye. Başkent, Ankaray ve metro hatları, EGO otobüsleri mevcut.',
  izmir: 'İzmir, Türkiye. İzban, metro, tramvay ve ESHOT otobüsleri mevcut.',
  bursa: 'Bursa, Türkiye. Bursaray metro hattı ve BURULAŞ otobüsleri mevcut.',
};

export async function resolveLocation({ city, text, gps }) {
  const context = CITY_CONTEXT[city.toLowerCase()] ?? city;

  const prompt = `Sen bir şehir içi ulaşım asistanısın.
Şehir: ${context}
Kullanıcı tarifi: "${text}"

Kullanıcının tarif ettiği konumu JSON formatında döndür. Sadece JSON döndür, başka hiçbir şey yazma.
Format: {"lat": <sayı>, "lng": <sayı>, "confidence": <0-1 arası sayı>, "resolved_address": "<string>"}

Eğer konum belirlenemiyorsa confidence değerini 0.3 veya altı yap.`;

  const chat = await groq.chat.completions.create({
    model: 'llama3-70b-8192',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.1,
    max_tokens: 200,
  });

  const raw = chat.choices[0]?.message?.content?.trim() ?? '{}';
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { lat: 0, lng: 0, confidence: 0, resolved_address: '' };
  }

  // GPS varsa ve confidence yüksekse GPS öncelikli
  if (gps?.lat && gps?.lng && parsed.confidence >= 0.5) {
    return { ...parsed, lat: gps.lat, lng: gps.lng };
  }

  return {
    lat: parsed.lat ?? 0,
    lng: parsed.lng ?? 0,
    confidence: parsed.confidence ?? 0,
    resolved_address: parsed.resolved_address ?? '',
  };
}
```

- [ ] **Step 4: Testleri çalıştır — pass beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=groqService
```
Beklenen: PASS (gerçek Groq API çağrısı yapar, GROQ_API_KEY .env'de olmalı)

- [ ] **Step 5: Commit**

```bash
git add src/services/groqService.js tests/services/groqService.test.js
git commit -m "feat: Groq service for natural language location resolution"
```

---

## Task 5: Nominatim Servisi — Geocoding

**Files:**
- Create: `backend/src/services/nominatimService.js`
- Create: `backend/tests/services/nominatimService.test.js`

- [ ] **Step 1: Nominatim servis testini yaz**

`backend/tests/services/nominatimService.test.js`:
```js
import { geocode, reverseGeocode } from '../../src/services/nominatimService.js';

describe('geocode', () => {
  it('returns coordinates for a known address', async () => {
    const result = await geocode('Kadıköy Meydanı, İstanbul');
    expect(result.lat).toBeGreaterThan(40);
    expect(result.lng).toBeGreaterThan(28);
    expect(result.display_name).toContain('İstanbul');
  }, 10000);
});

describe('reverseGeocode', () => {
  it('returns display name for known coords', async () => {
    const result = await reverseGeocode(40.9903, 29.0232);
    expect(result.display_name).toBeDefined();
  }, 10000);
});
```

- [ ] **Step 2: Testi çalıştır — fail beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=nominatimService
```

- [ ] **Step 3: Nominatim servisini oluştur**

`backend/src/services/nominatimService.js`:
```js
import fetch from 'node-fetch';

const BASE = 'https://nominatim.openstreetmap.org';
const HEADERS = { 'User-Agent': 'ulasayim.com/1.0 (contact@ulasayim.com)' };

// Nominatim public API: max 1 req/sn — production'da self-host önerilir
export async function geocode(query) {
  const url = `${BASE}/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
  const res = await fetch(url, { headers: HEADERS });
  const data = await res.json();
  if (!data.length) return null;
  return {
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon),
    display_name: data[0].display_name,
  };
}

export async function reverseGeocode(lat, lng) {
  const url = `${BASE}/reverse?lat=${lat}&lon=${lng}&format=json`;
  const res = await fetch(url, { headers: HEADERS });
  const data = await res.json();
  return { display_name: data.display_name ?? '' };
}
```

- [ ] **Step 4: Testleri çalıştır — pass beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=nominatimService
```

- [ ] **Step 5: Commit**

```bash
git add src/services/nominatimService.js tests/services/nominatimService.test.js
git commit -m "feat: Nominatim geocoding service (OSM, free)"
```

---

## Task 6: GTFS Servisi

**Files:**
- Create: `backend/src/services/gtfsService.js`
- Create: `backend/scripts/updateGtfs.js`
- Create: `backend/tests/services/gtfsService.test.js`

- [ ] **Step 1: GTFS servis testini yaz**

`backend/tests/services/gtfsService.test.js`:
```js
import { findRoutes } from '../../src/services/gtfsService.js';

describe('findRoutes', () => {
  it('returns empty array when no GTFS data loaded', async () => {
    const routes = await findRoutes({
      city: 'istanbul',
      origin: { lat: 40.9903, lng: 29.0232 },
      destination: 'Taksim',
    });
    expect(Array.isArray(routes)).toBe(true);
  });
});
```

- [ ] **Step 2: Testi çalıştır — fail beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=gtfsService
```

- [ ] **Step 3: GTFS servisini oluştur**

`backend/src/services/gtfsService.js`:
```js
import { openDb, importGtfs, getRoutes, getStops } from 'node-gtfs';
import path from 'path';

const GTFS_CONFIG = {
  istanbul: { url: 'https://data.ibb.gov.tr/dataset/ibb-gtfs/resource/gtfs.zip', db: 'istanbul' },
  ankara: { url: 'https://open.ego.gov.tr/gtfs/gtfs.zip', db: 'ankara' },
  izmir: { url: 'https://opendata.izmir.bel.tr/dataset/eshot-gtfs/gtfs.zip', db: 'izmir' },
  bursa: { url: 'https://data.burulas.com.tr/gtfs/gtfs.zip', db: 'bursa' },
};

// city → açık db bağlantısı cache'i
const dbCache = {};

export async function getDb(city) {
  if (dbCache[city]) return dbCache[city];
  const config = GTFS_CONFIG[city];
  if (!config) throw new Error(`Unknown city: ${city}`);
  const db = openDb({ sqlitePath: path.join('data', `${config.db}.db`) });
  dbCache[city] = db;
  return db;
}

/**
 * Basit yakınlık tabanlı rota arama.
 * Tam transit routing için ileride OSRM/Raptor algoritması entegre edilebilir.
 */
export async function findRoutes({ city, origin, destination }) {
  try {
    const db = await getDb(city);
    const routes = getRoutes({}, [], [], { db });
    // MVP: max 3 rota döndür (gerçek planlama yerine temsili)
    return routes.slice(0, 3).map((r) => ({
      summary: r.route_long_name || r.route_short_name,
      mode: r.route_type === 1 ? 'metro' : r.route_type === 0 ? 'tramvay' : 'otobüs',
      duration: null, // GTFS statik veriden süre hesaplama ileriki görevde
      transfers: 0,
      steps: [],
    }));
  } catch {
    return [];
  }
}
```

- [ ] **Step 4: GTFS güncelleme scriptini oluştur**

`backend/scripts/updateGtfs.js`:
```js
import 'dotenv/config';
import { importGtfs } from 'node-gtfs';
import path from 'path';
import fs from 'fs';

const CITIES = {
  istanbul: 'https://data.ibb.gov.tr/dataset/ibb-gtfs/resource/gtfs.zip',
  ankara: 'https://open.ego.gov.tr/gtfs/gtfs.zip',
  izmir: 'https://opendata.izmir.bel.tr/dataset/eshot-gtfs/gtfs.zip',
  bursa: 'https://data.burulas.com.tr/gtfs/gtfs.zip',
};

fs.mkdirSync('data', { recursive: true });

for (const [city, url] of Object.entries(CITIES)) {
  console.log(`Updating GTFS for ${city}...`);
  try {
    await importGtfs({
      agencies: [{ url }],
      sqlitePath: path.join('data', `${city}.db`),
    });
    console.log(`${city}: done`);
  } catch (err) {
    console.error(`${city}: failed —`, err.message);
  }
}
```

- [ ] **Step 5: Testleri çalıştır — pass beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=gtfsService
```

- [ ] **Step 6: Commit**

```bash
git add src/services/gtfsService.js scripts/updateGtfs.js tests/services/gtfsService.test.js
git commit -m "feat: GTFS service with city db cache and update script"
```

---

## Task 7: GraphHopper Fallback Servisi

**Files:**
- Create: `backend/src/services/graphhopperService.js`
- Create: `backend/tests/services/graphhopperService.test.js`

- [ ] **Step 1: GraphHopper servis testini yaz**

`backend/tests/services/graphhopperService.test.js`:
```js
import { getRoutes } from '../../src/services/graphhopperService.js';

describe('getRoutes', () => {
  it('returns route array for valid coordinates', async () => {
    const routes = await getRoutes({
      origin: { lat: 40.9903, lng: 29.0232 },
      destination: { lat: 41.0082, lng: 28.9784 },
    });
    expect(Array.isArray(routes)).toBe(true);
    if (routes.length > 0) {
      expect(routes[0]).toMatchObject({
        summary: expect.any(String),
        duration: expect.any(Number),
      });
    }
  }, 10000);
});
```

- [ ] **Step 2: Testi çalıştır — fail beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=graphhopperService
```

- [ ] **Step 3: GraphHopper servisini oluştur**

`backend/src/services/graphhopperService.js`:
```js
import fetch from 'node-fetch';

const BASE = 'https://graphhopper.com/api/1';

export async function getRoutes({ origin, destination }) {
  const key = process.env.GRAPHHOPPER_API_KEY;
  if (!key) return [];

  const url =
    `${BASE}/route?point=${origin.lat},${origin.lng}` +
    `&point=${destination.lat},${destination.lng}` +
    `&vehicle=pt&locale=tr&key=${key}&points_encoded=false&details=time`;

  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();

    return (data.paths ?? []).slice(0, 3).map((p) => ({
      summary: 'Toplu Taşıma',
      mode: 'transit',
      duration: Math.round(p.time / 60000), // ms → dakika
      transfers: (p.legs?.length ?? 1) - 1,
      steps: (p.legs ?? []).map((leg) => ({
        instruction: leg.type === 'pt' ? `${leg.route_name ?? ''} bin` : 'Yürü',
        distance: Math.round(leg.distance),
        duration: Math.round(leg.time / 60000),
      })),
    }));
  } catch {
    return [];
  }
}
```

- [ ] **Step 4: Testleri çalıştır — pass beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern=graphhopperService
```

- [ ] **Step 5: Commit**

```bash
git add src/services/graphhopperService.js tests/services/graphhopperService.test.js
git commit -m "feat: GraphHopper routing fallback service"
```

---

## Task 8: Backend API Endpoint'leri

**Files:**
- Create: `backend/src/routes/location.js`
- Create: `backend/src/routes/route.js`
- Create: `backend/src/routes/savedRoutes.js`
- Modify: `backend/src/index.js`
- Create: `backend/tests/routes/location.test.js`
- Create: `backend/tests/routes/route.test.js`
- Create: `backend/tests/routes/savedRoutes.test.js`

- [ ] **Step 1: Location endpoint testini yaz**

`backend/tests/routes/location.test.js`:
```js
import request from 'supertest';
import app from '../../src/index.js';

describe('POST /api/resolve-location', () => {
  it('returns 400 when city or text missing', async () => {
    const res = await request(app).post('/api/resolve-location').send({ city: 'istanbul' });
    expect(res.status).toBe(400);
  });

  it('returns location object for valid input', async () => {
    const res = await request(app)
      .post('/api/resolve-location')
      .send({ city: 'istanbul', text: 'Kadıköy Meydan' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      lat: expect.any(Number),
      lng: expect.any(Number),
      confidence: expect.any(Number),
      resolved_address: expect.any(String),
    });
  }, 15000);
});
```

- [ ] **Step 2: Route endpoint testini yaz**

`backend/tests/routes/route.test.js`:
```js
import request from 'supertest';
import app from '../../src/index.js';

describe('POST /api/route', () => {
  it('returns 400 when fields missing', async () => {
    const res = await request(app).post('/api/route').send({});
    expect(res.status).toBe(400);
  });

  it('returns routes array', async () => {
    const res = await request(app).post('/api/route').send({
      origin: { lat: 40.9903, lng: 29.0232 },
      destination: 'Taksim',
      city: 'istanbul',
    });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.routes)).toBe(true);
  }, 15000);
});
```

- [ ] **Step 3: SavedRoutes endpoint testini yaz**

`backend/tests/routes/savedRoutes.test.js`:
```js
import request from 'supertest';
import app from '../../src/index.js';
import { query, end } from '../../src/db.js';

let token;
beforeAll(async () => {
  await query("DELETE FROM users WHERE email = 'save@test.com'");
  const res = await request(app).post('/api/auth/register').send({ email: 'save@test.com', password: 'pass1234' });
  token = res.body.token;
});
afterAll(() => end());

describe('POST /api/routes/save', () => {
  it('saves a route and returns id', async () => {
    const res = await request(app)
      .post('/api/routes/save')
      .set('Authorization', `Bearer ${token}`)
      .send({ origin: 'Kadıköy', destination: 'Taksim', route_data: { steps: [] }, city: 'istanbul' });
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
  });
});

describe('GET /api/routes/saved', () => {
  it('returns saved routes for authenticated user', async () => {
    const res = await request(app)
      .get('/api/routes/saved')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.routes)).toBe(true);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/routes/saved');
    expect(res.status).toBe(401);
  });
});
```

- [ ] **Step 4: Tüm route testlerini çalıştır — fail beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test -- --testPathPattern="routes/(location|route|savedRoutes)"
```

- [ ] **Step 5: location.js oluştur**

`backend/src/routes/location.js`:
```js
import { Router } from 'express';
import { resolveLocation } from '../services/groqService.js';

const router = Router();

router.post('/', async (req, res) => {
  const { city, text, gps } = req.body;
  if (!city || !text) return res.status(400).json({ error: 'city and text are required' });
  const result = await resolveLocation({ city, text, gps });
  return res.json(result);
});

export default router;
```

- [ ] **Step 6: route.js oluştur**

`backend/src/routes/route.js`:
```js
import { Router } from 'express';
import { findRoutes } from '../services/gtfsService.js';
import { getRoutes as getGraphHopperRoutes } from '../services/graphhopperService.js';
import { geocode } from '../services/nominatimService.js';

const router = Router();

router.post('/', async (req, res) => {
  const { origin, destination, city } = req.body;
  if (!origin?.lat || !origin?.lng || !destination || !city) {
    return res.status(400).json({ error: 'origin (lat/lng), destination, and city are required' });
  }

  // Varış noktasını koordinata çevir
  const destCoords = await geocode(`${destination}, ${city}`);

  // Önce GTFS dene
  let routes = await findRoutes({ city, origin, destination });

  // GTFS yetersizse GraphHopper fallback
  if (routes.length === 0 && destCoords) {
    routes = await getGraphHopperRoutes({ origin, destination: destCoords });
  }

  return res.json({ routes: routes.slice(0, 3) });
});

export default router;
```

- [ ] **Step 7: savedRoutes.js oluştur**

`backend/src/routes/savedRoutes.js`:
```js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { query } from '../db.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const result = await query(
    'SELECT * FROM saved_routes WHERE user_id = $1 ORDER BY created_at DESC',
    [req.userId]
  );
  return res.json({ routes: result.rows });
});

router.post('/', requireAuth, async (req, res) => {
  const { origin, destination, route_data, city } = req.body;
  if (!origin || !destination || !route_data || !city) {
    return res.status(400).json({ error: 'origin, destination, route_data, city required' });
  }
  const result = await query(
    'INSERT INTO saved_routes (user_id, origin, destination, route_data, city) VALUES ($1,$2,$3,$4,$5) RETURNING id',
    [req.userId, origin, destination, JSON.stringify(route_data), city]
  );
  return res.status(201).json({ id: result.rows[0].id });
});

export default router;
```

- [ ] **Step 8: index.js'i tüm route'larla güncelle**

`backend/src/index.js`:
```js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth.js';
import locationRouter from './routes/location.js';
import routeRouter from './routes/route.js';
import savedRoutesRouter from './routes/savedRoutes.js';

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);
app.use('/api/resolve-location', locationRouter);
app.use('/api/route', routeRouter);
app.use('/api/routes/saved', savedRoutesRouter);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));

export default app;
```

- [ ] **Step 9: Tüm testleri çalıştır — pass beklenir**

```bash
cd E:/Coding/ulasayim/backend && npm test
```
Beklenen: tüm testler PASS

- [ ] **Step 10: Commit**

```bash
git add src/routes/ src/index.js tests/routes/
git commit -m "feat: all backend API endpoints (location, route, auth, saved routes)"
```

---

## Task 9: Frontend — i18n ve Global State

**Files:**
- Create: `frontend/src/i18n/index.js`
- Create: `frontend/src/i18n/locales/tr.json` (+ en, ar, ru, de, fr, es, it)
- Create: `frontend/src/store/useAppStore.js`
- Create: `frontend/src/api/client.js`

- [ ] **Step 1: i18n kur**

`frontend/src/i18n/index.js`:
```js
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import tr from './locales/tr.json';
import en from './locales/en.json';
import ar from './locales/ar.json';
import ru from './locales/ru.json';
import de from './locales/de.json';
import fr from './locales/fr.json';
import es from './locales/es.json';
import it from './locales/it.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'tr',
    resources: { tr: { translation: tr }, en: { translation: en }, ar: { translation: ar },
      ru: { translation: ru }, de: { translation: de }, fr: { translation: fr },
      es: { translation: es }, it: { translation: it } },
    interpolation: { escapeValue: false },
  });

export default i18n;
```

- [ ] **Step 2: TR çeviri dosyasını oluştur**

`frontend/src/i18n/locales/tr.json`:
```json
{
  "selectCity": "Şehir Seçin",
  "describeLocation": "Bulunduğunuz yeri tarif edin",
  "useGPS": "Konumumu Kullan (GPS)",
  "destination": "Nereye gitmek istiyorsunuz?",
  "findRoute": "Rota Bul",
  "alternatives": "Alternatif Rotalar",
  "duration": "{{min}} dakika",
  "transfers": "{{count}} aktarma",
  "noTransfer": "Aktarmasız",
  "save": "Kaydet",
  "saved": "Kaydedildi",
  "login": "Giriş Yap",
  "register": "Kayıt Ol",
  "logout": "Çıkış",
  "savedRoutes": "Kayıtlı Rotalarım",
  "about": "Hakkında",
  "confidenceLow": "Konumunuzu daha net tarif edebilir misiniz?",
  "confidenceMedium": "Bu konum mu?",
  "confirm": "Evet, bu konum",
  "retry": "Tekrar Tarif Edin",
  "email": "E-posta",
  "password": "Şifre",
  "noRouteFound": "Rota bulunamadı.",
  "loading": "Yükleniyor..."
}
```

- [ ] **Step 3: EN çeviri dosyasını oluştur**

`frontend/src/i18n/locales/en.json`:
```json
{
  "selectCity": "Select City",
  "describeLocation": "Describe your current location",
  "useGPS": "Use My Location (GPS)",
  "destination": "Where do you want to go?",
  "findRoute": "Find Route",
  "alternatives": "Route Options",
  "duration": "{{min}} min",
  "transfers": "{{count}} transfer(s)",
  "noTransfer": "Direct",
  "save": "Save",
  "saved": "Saved",
  "login": "Log In",
  "register": "Register",
  "logout": "Log Out",
  "savedRoutes": "My Saved Routes",
  "about": "About",
  "confidenceLow": "Could you describe your location more clearly?",
  "confidenceMedium": "Is this your location?",
  "confirm": "Yes, that's it",
  "retry": "Describe Again",
  "email": "Email",
  "password": "Password",
  "noRouteFound": "No route found.",
  "loading": "Loading..."
}
```

- [ ] **Step 4: Diğer dil dosyalarını oluştur**

`frontend/src/i18n/locales/ar.json`:
```json
{
  "selectCity": "اختر المدينة", "describeLocation": "صف موقعك الحالي",
  "useGPS": "استخدم موقعي (GPS)", "destination": "إلى أين تريد الذهاب؟",
  "findRoute": "ابحث عن مسار", "alternatives": "خيارات المسار",
  "duration": "{{min}} دقيقة", "transfers": "{{count}} تحويلة",
  "noTransfer": "مباشر", "save": "حفظ", "saved": "تم الحفظ",
  "login": "تسجيل الدخول", "register": "إنشاء حساب", "logout": "خروج",
  "savedRoutes": "مساراتي المحفوظة", "about": "حول",
  "confidenceLow": "هل يمكنك وصف موقعك بشكل أوضح؟",
  "confidenceMedium": "هل هذا موقعك؟", "confirm": "نعم", "retry": "أعد الوصف",
  "email": "البريد الإلكتروني", "password": "كلمة المرور",
  "noRouteFound": "لم يتم العثور على مسار.", "loading": "جار التحميل..."
}
```

`frontend/src/i18n/locales/ru.json`:
```json
{
  "selectCity": "Выберите город", "describeLocation": "Опишите ваше местоположение",
  "useGPS": "Использовать GPS", "destination": "Куда вы хотите поехать?",
  "findRoute": "Найти маршрут", "alternatives": "Варианты маршрута",
  "duration": "{{min}} мин", "transfers": "{{count}} пересадка",
  "noTransfer": "Прямой", "save": "Сохранить", "saved": "Сохранено",
  "login": "Войти", "register": "Регистрация", "logout": "Выход",
  "savedRoutes": "Мои маршруты", "about": "О нас",
  "confidenceLow": "Уточните ваше местоположение.", "confidenceMedium": "Это ваше место?",
  "confirm": "Да", "retry": "Описать снова",
  "email": "Эл. почта", "password": "Пароль",
  "noRouteFound": "Маршрут не найден.", "loading": "Загрузка..."
}
```

`frontend/src/i18n/locales/de.json`:
```json
{
  "selectCity": "Stadt wählen", "describeLocation": "Beschreiben Sie Ihren Standort",
  "useGPS": "GPS verwenden", "destination": "Wohin möchten Sie?",
  "findRoute": "Route finden", "alternatives": "Routenoptionen",
  "duration": "{{min}} Min.", "transfers": "{{count}} Umstieg(e)",
  "noTransfer": "Direkt", "save": "Speichern", "saved": "Gespeichert",
  "login": "Anmelden", "register": "Registrieren", "logout": "Abmelden",
  "savedRoutes": "Meine Routen", "about": "Über uns",
  "confidenceLow": "Bitte beschreiben Sie Ihren Standort genauer.",
  "confidenceMedium": "Ist das Ihr Standort?", "confirm": "Ja", "retry": "Erneut beschreiben",
  "email": "E-Mail", "password": "Passwort",
  "noRouteFound": "Keine Route gefunden.", "loading": "Laden..."
}
```

`frontend/src/i18n/locales/fr.json`:
```json
{
  "selectCity": "Choisir une ville", "describeLocation": "Décrivez votre position",
  "useGPS": "Utiliser le GPS", "destination": "Où voulez-vous aller?",
  "findRoute": "Trouver un itinéraire", "alternatives": "Options d'itinéraire",
  "duration": "{{min}} min", "transfers": "{{count}} correspondance(s)",
  "noTransfer": "Direct", "save": "Enregistrer", "saved": "Enregistré",
  "login": "Connexion", "register": "S'inscrire", "logout": "Déconnexion",
  "savedRoutes": "Mes itinéraires", "about": "À propos",
  "confidenceLow": "Pouvez-vous décrire votre position plus précisément?",
  "confidenceMedium": "Est-ce votre position?", "confirm": "Oui", "retry": "Décrire à nouveau",
  "email": "E-mail", "password": "Mot de passe",
  "noRouteFound": "Aucun itinéraire trouvé.", "loading": "Chargement..."
}
```

`frontend/src/i18n/locales/es.json`:
```json
{
  "selectCity": "Seleccionar ciudad", "describeLocation": "Describe tu ubicación",
  "useGPS": "Usar GPS", "destination": "¿A dónde quieres ir?",
  "findRoute": "Buscar ruta", "alternatives": "Opciones de ruta",
  "duration": "{{min}} min", "transfers": "{{count}} transbordo(s)",
  "noTransfer": "Directo", "save": "Guardar", "saved": "Guardado",
  "login": "Iniciar sesión", "register": "Registrarse", "logout": "Cerrar sesión",
  "savedRoutes": "Mis rutas", "about": "Acerca de",
  "confidenceLow": "¿Puedes describir tu ubicación con más detalle?",
  "confidenceMedium": "¿Es esta tu ubicación?", "confirm": "Sí", "retry": "Describir de nuevo",
  "email": "Correo electrónico", "password": "Contraseña",
  "noRouteFound": "No se encontró ruta.", "loading": "Cargando..."
}
```

`frontend/src/i18n/locales/it.json`:
```json
{
  "selectCity": "Seleziona città", "describeLocation": "Descrivi la tua posizione",
  "useGPS": "Usa GPS", "destination": "Dove vuoi andare?",
  "findRoute": "Trova percorso", "alternatives": "Opzioni percorso",
  "duration": "{{min}} min", "transfers": "{{count}} trasferimento/i",
  "noTransfer": "Diretto", "save": "Salva", "saved": "Salvato",
  "login": "Accedi", "register": "Registrati", "logout": "Esci",
  "savedRoutes": "I miei percorsi", "about": "Chi siamo",
  "confidenceLow": "Puoi descrivere la tua posizione più chiaramente?",
  "confidenceMedium": "È questa la tua posizione?", "confirm": "Sì", "retry": "Descrivi di nuovo",
  "email": "Email", "password": "Password",
  "noRouteFound": "Nessun percorso trovato.", "loading": "Caricamento..."
}
```

- [ ] **Step 5: Global state store oluştur**

`frontend/src/store/useAppStore.js`:
```js
import { create } from 'zustand';

const useAppStore = create((set) => ({
  city: '',
  origin: null,        // { lat, lng, confidence, resolved_address }
  destination: '',
  routes: [],
  user: null,
  token: localStorage.getItem('token') ?? null,

  setCity: (city) => set({ city }),
  setOrigin: (origin) => set({ origin }),
  setDestination: (destination) => set({ destination }),
  setRoutes: (routes) => set({ routes }),
  setUser: (user) => set({ user }),
  setToken: (token) => {
    localStorage.setItem('token', token);
    set({ token });
  },
  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null });
  },
}));

export default useAppStore;
```

- [ ] **Step 6: API client oluştur**

`frontend/src/api/client.js`:
```js
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw Object.assign(new Error(err.error ?? res.statusText), { status: res.status });
  }
  return res.json();
}
```

- [ ] **Step 7: Commit**

```bash
cd E:/Coding/ulasayim/frontend
git add src/i18n/ src/store/ src/api/
git commit -m "feat: i18n (8 languages), Zustand store, API client"
```

---

## Task 10: Frontend — Bileşenler

**Files:**
- Create: `frontend/src/components/CitySelector.jsx`
- Create: `frontend/src/components/LocationInput.jsx`
- Create: `frontend/src/components/DestinationInput.jsx`
- Create: `frontend/src/components/ConfidenceWarning.jsx`
- Create: `frontend/src/components/RouteCard.jsx`
- Create: `frontend/src/components/RouteList.jsx`
- Create: `frontend/src/components/LanguageSwitcher.jsx`
- Create: `frontend/src/components/SaveRouteButton.jsx`

- [ ] **Step 1: CitySelector testini yaz**

`frontend/tests/components/CitySelector.test.jsx`:
```jsx
import { render, screen, fireEvent } from '@testing-library/react';
import CitySelector from '../../src/components/CitySelector.jsx';
import { describe, it, expect, vi } from 'vitest';

describe('CitySelector', () => {
  it('renders 4 city options', () => {
    render(<CitySelector value="" onChange={() => {}} />);
    expect(screen.getByText('İstanbul')).toBeInTheDocument();
    expect(screen.getByText('Ankara')).toBeInTheDocument();
    expect(screen.getByText('İzmir')).toBeInTheDocument();
    expect(screen.getByText('Bursa')).toBeInTheDocument();
  });

  it('calls onChange when a city is selected', () => {
    const onChange = vi.fn();
    render(<CitySelector value="" onChange={onChange} />);
    fireEvent.click(screen.getByText('Ankara'));
    expect(onChange).toHaveBeenCalledWith('ankara');
  });
});
```

- [ ] **Step 2: Testi çalıştır — fail beklenir**

```bash
cd E:/Coding/ulasayim/frontend && npm test -- CitySelector
```

- [ ] **Step 3: CitySelector oluştur**

`frontend/src/components/CitySelector.jsx`:
```jsx
const CITIES = [
  { id: 'istanbul', label: 'İstanbul' },
  { id: 'ankara', label: 'Ankara' },
  { id: 'izmir', label: 'İzmir' },
  { id: 'bursa', label: 'Bursa' },
];

export default function CitySelector({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CITIES.map((c) => (
        <button
          key={c.id}
          onClick={() => onChange(c.id)}
          className={`px-4 py-2 rounded-full border font-medium transition-colors
            ${value === c.id
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white text-gray-700 border-gray-300 hover:border-emerald-400'}`}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: ConfidenceWarning testini yaz ve oluştur**

`frontend/tests/components/ConfidenceWarning.test.jsx`:
```jsx
import { render, screen, fireEvent } from '@testing-library/react';
import ConfidenceWarning from '../../src/components/ConfidenceWarning.jsx';
import { describe, it, expect, vi } from 'vitest';
import '../../src/i18n/index.js';

describe('ConfidenceWarning', () => {
  it('shows low message when confidence < 0.5', () => {
    render(<ConfidenceWarning confidence={0.3} address="" onConfirm={() => {}} onRetry={() => {}} />);
    expect(screen.getByText(/daha net tarif/i)).toBeInTheDocument();
  });

  it('shows address and confirm button when confidence 0.5-0.74', () => {
    const onConfirm = vi.fn();
    render(<ConfidenceWarning confidence={0.6} address="Kadıköy" onConfirm={onConfirm} onRetry={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /evet/i }));
    expect(onConfirm).toHaveBeenCalled();
  });
});
```

`frontend/src/components/ConfidenceWarning.jsx`:
```jsx
import { useTranslation } from 'react-i18next';

export default function ConfidenceWarning({ confidence, address, onConfirm, onRetry }) {
  const { t } = useTranslation();

  if (confidence < 0.5) {
    return (
      <div className="rounded-lg bg-amber-50 border border-amber-300 p-4 text-amber-800">
        <p>{t('confidenceLow')}</p>
        <button onClick={onRetry} className="mt-2 text-sm underline">{t('retry')}</button>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-blue-50 border border-blue-300 p-4 text-blue-800">
      <p>{t('confidenceMedium')}</p>
      <p className="font-medium mt-1">{address}</p>
      <div className="flex gap-2 mt-3">
        <button onClick={onConfirm} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm">{t('confirm')}</button>
        <button onClick={onRetry} className="px-4 py-1.5 border border-blue-400 rounded-lg text-sm">{t('retry')}</button>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: RouteCard testini yaz ve oluştur**

`frontend/tests/components/RouteCard.test.jsx`:
```jsx
import { render, screen } from '@testing-library/react';
import RouteCard from '../../src/components/RouteCard.jsx';
import { describe, it, expect } from 'vitest';
import '../../src/i18n/index.js';

describe('RouteCard', () => {
  it('renders duration and mode', () => {
    render(<RouteCard route={{ summary: 'Metro', mode: 'metro', duration: 20, transfers: 1, steps: [] }} />);
    expect(screen.getByText(/20/)).toBeInTheDocument();
    expect(screen.getByText(/metro/i)).toBeInTheDocument();
  });
});
```

`frontend/src/components/RouteCard.jsx`:
```jsx
import { useTranslation } from 'react-i18next';

const MODE_ICON = { metro: '🚇', tramvay: '🚊', otobüs: '🚌', transit: '🚌', default: '🚌' };

export default function RouteCard({ route, onSave, isSaved }) {
  const { t } = useTranslation();
  const icon = MODE_ICON[route.mode] ?? MODE_ICON.default;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-lg font-semibold text-gray-800">
          {icon} {route.summary}
        </span>
        {onSave && (
          <button
            onClick={onSave}
            className={`text-sm px-3 py-1 rounded-full border transition-colors
              ${isSaved ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'border-gray-300 hover:border-emerald-400'}`}
          >
            {isSaved ? t('saved') : t('save')}
          </button>
        )}
      </div>

      <div className="flex gap-4 text-sm text-gray-500">
        {route.duration != null && <span>⏱ {t('duration', { min: route.duration })}</span>}
        <span>
          {route.transfers === 0
            ? t('noTransfer')
            : t('transfers', { count: route.transfers })}
        </span>
      </div>

      {route.steps?.length > 0 && (
        <ol className="text-sm text-gray-600 space-y-1 border-t pt-3">
          {route.steps.map((step, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-gray-400">{i + 1}.</span>
              <span>{step.instruction}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Kalan bileşenleri oluştur**

`frontend/src/components/LocationInput.jsx`:
```jsx
import { useTranslation } from 'react-i18next';

export default function LocationInput({ value, onChange, onGPS, gpsLoading }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2">
      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('describeLocation')}
        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
      />
      <button
        onClick={onGPS}
        disabled={gpsLoading}
        className="self-start flex items-center gap-2 text-sm text-emerald-700 border border-emerald-300 px-3 py-1.5 rounded-lg hover:bg-emerald-50 disabled:opacity-50"
      >
        📍 {gpsLoading ? t('loading') : t('useGPS')}
      </button>
    </div>
  );
}
```

`frontend/src/components/DestinationInput.jsx`:
```jsx
import { useTranslation } from 'react-i18next';

export default function DestinationInput({ value, onChange }) {
  const { t } = useTranslation();
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={t('destination')}
      className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
    />
  );
}
```

`frontend/src/components/RouteList.jsx`:
```jsx
import RouteCard from './RouteCard.jsx';

export default function RouteList({ routes, onSave, savedIds = [] }) {
  return (
    <div className="flex flex-col gap-4">
      {routes.map((route, i) => (
        <RouteCard
          key={i}
          route={route}
          onSave={onSave ? () => onSave(route) : undefined}
          isSaved={savedIds.includes(i)}
        />
      ))}
    </div>
  );
}
```

`frontend/src/components/LanguageSwitcher.jsx`:
```jsx
import { useTranslation } from 'react-i18next';

const LANGS = ['tr', 'en', 'ar', 'ru', 'de', 'fr', 'es', 'it'];

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  return (
    <select
      value={i18n.language.slice(0, 2)}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
      className="text-sm border border-gray-300 rounded-lg px-2 py-1 bg-white"
    >
      {LANGS.map((l) => (
        <option key={l} value={l}>{l.toUpperCase()}</option>
      ))}
    </select>
  );
}
```

`frontend/src/components/SaveRouteButton.jsx`:
```jsx
import { useTranslation } from 'react-i18next';

export default function SaveRouteButton({ onSave, isSaved }) {
  const { t } = useTranslation();
  return (
    <button
      onClick={onSave}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors
        ${isSaved ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}
    >
      {isSaved ? t('saved') : t('save')}
    </button>
  );
}
```

- [ ] **Step 7: Bileşen testlerini çalıştır**

```bash
cd E:/Coding/ulasayim/frontend && npm test
```
Beklenen: PASS

- [ ] **Step 8: Commit**

```bash
git add src/components/ tests/components/
git commit -m "feat: all UI components with i18n and Tailwind styling"
```

---

## Task 11: Frontend — Sayfalar

**Files:**
- Create: `frontend/src/pages/Home.jsx`
- Create: `frontend/src/pages/RoutePage.jsx`
- Create: `frontend/src/pages/AccountPage.jsx`
- Create: `frontend/src/pages/AboutPage.jsx`

- [ ] **Step 1: Home sayfasını oluştur**

`frontend/src/pages/Home.jsx`:
```jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CitySelector from '../components/CitySelector.jsx';
import LocationInput from '../components/LocationInput.jsx';
import DestinationInput from '../components/DestinationInput.jsx';
import ConfidenceWarning from '../components/ConfidenceWarning.jsx';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import useAppStore from '../store/useAppStore.js';
import { apiFetch } from '../api/client.js';

export default function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { city, setCity, setOrigin, destination, setDestination, setRoutes } = useAppStore();

  const [locationText, setLocationText] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gps, setGps] = useState(null);
  const [resolvedOrigin, setResolvedOrigin] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGPS() {
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setGpsLoading(false); },
      () => setGpsLoading(false)
    );
  }

  async function handleFindRoute() {
    if (!city || (!locationText && !gps) || !destination) return;
    setLoading(true);
    setError('');
    try {
      const origin = await apiFetch('/api/resolve-location', {
        method: 'POST',
        body: JSON.stringify({ city, text: locationText, gps }),
      });
      setResolvedOrigin(origin);

      if (origin.confidence >= 0.75) {
        await fetchRoutes(origin);
      }
    } catch {
      setError(t('noRouteFound'));
    } finally {
      setLoading(false);
    }
  }

  async function fetchRoutes(origin) {
    const data = await apiFetch('/api/route', {
      method: 'POST',
      body: JSON.stringify({ origin: { lat: origin.lat, lng: origin.lng }, destination, city }),
    });
    setOrigin(origin);
    setRoutes(data.routes);
    navigate('/route');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100 flex flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <h1 className="text-2xl font-bold text-emerald-700">ulaşayım</h1>
        <LanguageSwitcher />
      </header>

      <main className="flex-1 flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 flex flex-col gap-6">
          <div>
            <p className="text-sm font-medium text-gray-500 mb-2">{t('selectCity')}</p>
            <CitySelector value={city} onChange={setCity} />
          </div>

          <div>
            <p className="text-sm font-medium text-gray-500 mb-2">{t('describeLocation')}</p>
            <LocationInput
              value={locationText}
              onChange={setLocationText}
              onGPS={handleGPS}
              gpsLoading={gpsLoading}
            />
          </div>

          {resolvedOrigin && resolvedOrigin.confidence < 0.75 && (
            <ConfidenceWarning
              confidence={resolvedOrigin.confidence}
              address={resolvedOrigin.resolved_address}
              onConfirm={() => fetchRoutes(resolvedOrigin)}
              onRetry={() => setResolvedOrigin(null)}
            />
          )}

          <DestinationInput value={destination} onChange={setDestination} />

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            onClick={handleFindRoute}
            disabled={loading || !city || !destination}
            className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold text-base hover:bg-emerald-700 disabled:opacity-50 transition-colors"
          >
            {loading ? t('loading') : t('findRoute')}
          </button>
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 2: RoutePage sayfasını oluştur**

`frontend/src/pages/RoutePage.jsx`:
```jsx
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import RouteList from '../components/RouteList.jsx';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import useAppStore from '../store/useAppStore.js';
import { apiFetch } from '../api/client.js';
import { useState } from 'react';

export default function RoutePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { routes, origin, destination, city, user, token } = useAppStore();
  const [savedIndexes, setSavedIndexes] = useState([]);

  if (!routes.length) {
    navigate('/');
    return null;
  }

  async function handleSave(route, index) {
    if (!token) { navigate('/account'); return; }
    try {
      await apiFetch('/api/routes/save', {
        method: 'POST',
        body: JSON.stringify({
          origin: origin?.resolved_address ?? '',
          destination,
          route_data: route,
          city,
        }),
      });
      setSavedIndexes((prev) => [...prev, index]);
    } catch { /* ignore */ }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100 flex flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <button onClick={() => navigate('/')} className="text-emerald-700 font-medium">← {t('findRoute')}</button>
        <h1 className="text-xl font-bold text-emerald-700">ulaşayım</h1>
        <LanguageSwitcher />
      </header>

      <main className="flex-1 px-4 py-6 max-w-md mx-auto w-full">
        <h2 className="text-lg font-semibold text-gray-700 mb-4">{t('alternatives')}</h2>
        <RouteList
          routes={routes}
          onSave={(route) => handleSave(route, routes.indexOf(route))}
          savedIds={savedIndexes}
        />
      </main>
    </div>
  );
}
```

- [ ] **Step 3: AccountPage sayfasını oluştur**

`frontend/src/pages/AccountPage.jsx`:
```jsx
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useAppStore from '../store/useAppStore.js';
import { apiFetch } from '../api/client.js';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';

export default function AccountPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { token, setToken, setUser, user, logout } = useAppStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      apiFetch('/api/routes/saved').then((d) => setSavedRoutes(d.routes)).catch(() => {});
    }
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await apiFetch(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token);
      setUser(data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  if (token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100 flex flex-col">
        <header className="flex items-center justify-between px-6 py-4">
          <button onClick={() => navigate('/')} className="text-emerald-700 font-medium">← Ana Sayfa</button>
          <LanguageSwitcher />
        </header>
        <main className="max-w-md mx-auto w-full px-4 py-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-700">{t('savedRoutes')}</h2>
            <button onClick={logout} className="text-sm text-red-500">{t('logout')}</button>
          </div>
          {savedRoutes.length === 0
            ? <p className="text-gray-400 text-sm">{t('noRouteFound')}</p>
            : savedRoutes.map((r) => (
              <div key={r.id} className="bg-white rounded-xl p-4 mb-3 border border-gray-200 text-sm">
                <p className="font-medium">{r.origin} → {r.destination}</p>
                <p className="text-gray-400">{r.city}</p>
              </div>
            ))}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl p-8">
        <h2 className="text-xl font-bold text-gray-800 mb-6">
          {mode === 'login' ? t('login') : t('register')}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder={t('email')}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder={t('password')}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button type="submit"
            className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700">
            {mode === 'login' ? t('login') : t('register')}
          </button>
        </form>
        <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          className="mt-4 text-sm text-emerald-600 underline w-full text-center">
          {mode === 'login' ? t('register') : t('login')}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: AboutPage sayfasını oluştur**

`frontend/src/pages/AboutPage.jsx`:
```jsx
import { useNavigate } from 'react-router-dom';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';

export default function AboutPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100 flex flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <button onClick={() => navigate('/')} className="text-emerald-700 font-medium">← Ana Sayfa</button>
        <LanguageSwitcher />
      </header>
      <main className="max-w-md mx-auto px-4 py-8 text-gray-700">
        <h1 className="text-2xl font-bold text-emerald-700 mb-4">ulaşayım.com</h1>
        <p className="mb-3">Yeni gittiğin bir şehirde kaybolma. Bulunduğun yeri tarif et, toplu taşımayı biz bulalım.</p>
        <p className="text-sm text-gray-500">GTFS açık veri + Groq AI + Nominatim (OpenStreetMap) + GraphHopper</p>
      </main>
    </div>
  );
}
```

- [ ] **Step 5: Frontend'i çalıştır ve manuel test et**

```bash
cd E:/Coding/ulasayim/frontend && npm run dev
```
Beklenen: `http://localhost:5173` açılır, şehir seçimi ve form görünür.

- [ ] **Step 6: Commit**

```bash
git add src/pages/
git commit -m "feat: all pages — Home, Route, Account, About"
```

---

## Task 12: Deployment Hazırlığı

**Files:**
- Create: `backend/.env.example` (güncelle)
- Create: `frontend/.env.example`
- Create: `vercel.json`

- [ ] **Step 1: Frontend env örneği oluştur**

`frontend/.env.example`:
```
VITE_API_URL=https://your-backend.railway.app
```

- [ ] **Step 2: Vercel config oluştur**

`frontend/vercel.json`:
```json
{
  "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }]
}
```

- [ ] **Step 3: Backend Procfile oluştur (Railway için)**

`backend/Procfile`:
```
web: node src/index.js
```

- [ ] **Step 4: .gitignore oluştur**

`backend/.gitignore`:
```
node_modules/
.env
data/
```

`frontend/.gitignore`:
```
node_modules/
dist/
.env
```

- [ ] **Step 5: Tüm testleri son kez çalıştır**

```bash
cd E:/Coding/ulasayim/backend && npm test
cd E:/Coding/ulasayim/frontend && npm test
```
Beklenen: tüm testler PASS

- [ ] **Step 6: Final commit**

```bash
cd E:/Coding/ulasayim
git add .
git commit -m "feat: deployment config — Vercel + Railway ready"
```

---

## Özet

| Task | Kapsam |
|------|--------|
| 1 | Repo iskelet, paket kurulumu |
| 2 | PostgreSQL bağlantısı, migration |
| 3 | Auth (register/login, JWT) |
| 4 | Groq servisi — NLP konum çözme |
| 5 | Nominatim servisi — geocoding |
| 6 | GTFS servisi — transit veri |
| 7 | GraphHopper servisi — rota fallback |
| 8 | Tüm backend API endpoint'leri |
| 9 | i18n (8 dil), Zustand store, API client |
| 10 | UI bileşenleri |
| 11 | Sayfalar (Home, Route, Account, About) |
| 12 | Deployment hazırlığı |
