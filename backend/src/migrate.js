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
