// Small fetch wrapper. Mocked auth: the signed-in user's id goes in a header.
export function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}
export function setUser(user) {
  if (user) localStorage.setItem('user', JSON.stringify(user));
  else localStorage.removeItem('user');
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const user = getUser();
  const headers = {};
  if (user) headers['x-user-id'] = String(user.id);
  if (body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch('/api' + path, {
    method,
    headers,
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
