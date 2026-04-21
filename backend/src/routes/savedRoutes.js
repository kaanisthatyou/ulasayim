import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Tüm bu route'lar requireAuth ile korumalı
router.use(requireAuth);

// ─── GET /api/saved-routes ────────────────────────────────────────────────────
// Kullanıcının kayıtlı rotalarını listeler (yeniden eskiye)
router.get('/', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, origin, destination, route_data, city, created_at
       FROM saved_routes
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.userId]
    );
    return res.json({ routes: result.rows });
  } catch (err) {
    console.error('Get saved routes error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── POST /api/saved-routes ───────────────────────────────────────────────────
// Yeni rota kaydet
router.post('/', async (req, res) => {
  const { origin, destination, route_data, city } = req.body;

  if (!origin || !destination || !route_data || !city) {
    return res.status(400).json({
      error: 'origin, destination, route_data and city are required'
    });
  }

  try {
    const result = await query(
      `INSERT INTO saved_routes (user_id, origin, destination, route_data, city)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, origin, destination, route_data, city, created_at`,
      [req.userId, origin, destination, route_data, city]
    );
    return res.status(201).json({ route: result.rows[0] });
  } catch (err) {
    console.error('Save route error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── DELETE /api/saved-routes/:id ────────────────────────────────────────────
// Rotayı sil (sadece kendi rotasını silebilir — user_id kontrolü var)
router.delete('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'invalid route id' });

  try {
    const result = await query(
      'DELETE FROM saved_routes WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Route not found or not yours' });
    }
    return res.status(204).send();
  } catch (err) {
    console.error('Delete route error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
