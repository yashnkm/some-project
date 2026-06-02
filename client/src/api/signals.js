// Typed-ish API client. The single place that knows the backend URL and the
// shape of requests/responses. Throws an Error carrying server field details
// so the form can render inline validation feedback.

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (res.status === 204) return null;

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(body.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.details = body.details || null; // [{ field, message }]
    throw error;
  }

  return body;
}

export const signalsApi = {
  list: () => request('/api/signals'),
  get: (id) => request(`/api/signals/${id}`),
  create: (payload) =>
    request('/api/signals', { method: 'POST', body: JSON.stringify(payload) }),
  remove: (id) => request(`/api/signals/${id}`, { method: 'DELETE' }),
};
