
const B = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api`;

const endpoint = (path: string) =>
  `${B}/${path.replace(/^\/+/, '')}`;

const H = { 'Content-Type': 'application/json' };

async function j(r: Response) {
  const body = await r.json().catch(() => ({}));

  if (!r.ok) {
    throw new Error(body.error ?? r.statusText);
  }

  return body;
}

export const api = {
  get: (p: string) => fetch(endpoint(p)).then(j),

  post: (p: string, b: unknown) =>
    fetch(endpoint(p), {
      method: 'POST',
      headers: H,
      body: JSON.stringify(b),
    }).then(j),

  put: (p: string, b: unknown) =>
    fetch(endpoint(p), {
      method: 'PUT',
      headers: H,
      body: JSON.stringify(b),
    }).then(j),

  del: (p: string) =>
    fetch(endpoint(p), { method: 'DELETE' }).then(j),
};

