const B = (import.meta.env.VITE_API_URL ?? '') + '/api';
const H = { 'Content-Type': 'application/json' };
async function j(r: Response) {
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error ?? r.statusText);
  return body;
}
export const api = {
  get: (p: string) => fetch(B + p).then(j),
  post: (p: string, b: unknown) => fetch(B + p, { method: 'POST', headers: H, body: JSON.stringify(b) }).then(j),
  put: (p: string, b: unknown) => fetch(B + p, { method: 'PUT', headers: H, body: JSON.stringify(b) }).then(j),
  del: (p: string) => fetch(B + p, { method: 'DELETE' }).then(j),
};
