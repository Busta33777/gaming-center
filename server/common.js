// Small helpers used by worker.js and account.js.
const enc = new TextEncoder();
export const size = s => enc.encode(s).length;
export const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const secret = () => hex(crypto.getRandomValues(new Uint8Array(32)));

export const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
export const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...HEAD, 'content-type': 'application/json' } });
export const no = (status, error) => json({ error }, status);

// A request's body as an object, or null when it is too big or isn't one.
export async function body(req, max) {
  if (+req.headers.get('content-length') > max) return null;
  const t = await req.text();
  if (size(t) > max) return null;
  try {
    const o = JSON.parse(t);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch {
    return null;
  }
}
// The same for packed data, which is only stored and never opened here.
export async function packed(req, max) {
  if (+req.headers.get('content-length') > max) return null;
  const b = await req.arrayBuffer();
  return b.byteLength > 0 && b.byteLength <= max ? b : null;
}
