import { query, end } from '../src/db.js';

describe('db connection', () => {
  afterAll(() => end());

  it('connects and returns result', async () => {
    const result = await query('SELECT 1 AS val');
    expect(result.rows[0].val).toBe(1);
  });
});
