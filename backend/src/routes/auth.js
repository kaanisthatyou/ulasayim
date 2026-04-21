import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// ─── Yardımcılar ──────────────────────────────────────────────────────────────
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateAuth(email, password) {
  if (!email || !password)            return 'email and password required';
  if (!emailRegex.test(email))        return 'invalid email format';
  if (password.length < 8)            return 'password must be at least 8 characters';
  return null;
}

// ─── POST /api/auth/register ──────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  const { email, password, lang = 'tr' } = req.body;

  const validationError = validateAuth(email, password);
  if (validationError) return res.status(400).json({ error: validationError });

  const hash = await bcrypt.hash(password, 10);
  try {
    const result = await query(
      'INSERT INTO users (email, password_hash, lang) VALUES ($1, $2, $3) RETURNING id, email, lang',
      [email.toLowerCase().trim(), hash, lang]
    );
    const user = result.rows[0];
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'email already in use' });
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const validationError = validateAuth(email, password);
  if (validationError) return res.status(400).json({ error: validationError });

  try {
    const result = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    const user = result.rows[0];
    if (!user) return res.status(401).json({ error: 'invalid credentials' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'invalid credentials' });

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: { id: user.id, email: user.email, lang: user.lang } });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /api/auth/me (korumalı) ─────────────────────────────────────────────
router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await query(
      'SELECT id, email, lang, created_at FROM users WHERE id = $1',
      [req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'user not found' });
    return res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── PATCH /api/auth/me (korumalı) ───────────────────────────────────────────
router.patch('/me', requireAuth, async (req, res) => {
  const { lang } = req.body;
  if (!lang) return res.status(400).json({ error: 'lang field required' });
  try {
    const result = await query(
      'UPDATE users SET lang = $1 WHERE id = $2 RETURNING id, email, lang',
      [lang, req.userId]
    );
    return res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Update me error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
