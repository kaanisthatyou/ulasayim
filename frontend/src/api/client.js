const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3005';
async function request(path, options = {}) {
  const token = localStorage.getItem('ulasayim_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.append('_t', Date.now().toString());

  const res = await fetch(url.toString(), { ...options, headers });

  // 204 No Content için body parse etme
  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({ error: res.statusText }));

  if (!res.ok) {
    const error = new Error(data.error || `HTTP ${res.status}`);
    error.status = res.status;
    throw error;
  }

  return data;
}

export const api = {
  get:    (path)        => request(path),
  post:   (path, body)  => request(path, { method: 'POST',  body: JSON.stringify(body) }),
  patch:  (path, body)  => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path)        => request(path, { method: 'DELETE' })
};
