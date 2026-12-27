import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';

// `__Host-` makes a browser refuse the cookie without Secure or with a Domain.
export const sessionCookie = '__Host-stats-session';
export const flowCookie = '__Host-stats-flow';
export const flowSeconds = 600;
export const sessionSeconds = 8 * 60 * 60;
// Browsers drop longer cookies.
const maxCookie = 3800;

export const randomText = () => randomBytes(32).toString('base64url');
export const challenge = verifier => createHash('sha256').update(verifier).digest('base64url');
export function sameText(a, b) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }

// Each cookie has its own key, so one can never be opened as the other.
const keyFor = (name, secret) => Buffer.from(hkdfSync('sha256', secret, '', name, 32));
export function seal(name, value, seconds, secret, now = Date.now()) {
  const nonce = randomBytes(12), cipher = createCipheriv('aes-256-gcm', keyFor(name, secret), nonce);
  const body = Buffer.concat([cipher.update(JSON.stringify({ ...value, expires: now + seconds * 1000 })), cipher.final()]);
  const text = Buffer.concat([nonce, cipher.getAuthTag(), body]).toString('base64url');
  if (text.length > maxCookie) throw new Error('The cookie is too long');
  return text;
}
export function unseal(name, text, secret, now = Date.now()) {
  if (!text) return null;
  try {
    const bytes = Buffer.from(text, 'base64url'), cipher = createDecipheriv('aes-256-gcm', keyFor(name, secret), bytes.subarray(0, 12), { authTagLength: 16 });
    cipher.setAuthTag(bytes.subarray(12, 28));
    const value = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString());
    return now < value.expires ? value : null;
  } catch { return null; }
}

// Lax, not Strict: GitHub sends the browser back from another site, and the cookie has to come along.
export const setCookie = (name, value, seconds) => `${name}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${seconds}`;
export const clearCookie = name => setCookie(name, '', 0);
export function readCookie(header, name) {
  const values = (header ?? '').split(';').map(part => part.trim()).filter(part => part.startsWith(`${name}=`)).map(part => part.slice(name.length + 1));
  return values.length === 1 ? values[0] : '';
}
