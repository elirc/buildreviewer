import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

/** Derive the AES-256 key from APP_SECRET, per spec (§6). */
export function deriveKey(appSecret: string): Buffer {
  return scryptSync(appSecret, 'reviewdeck-salt', 32);
}

/** Encrypt a token with AES-256-GCM → "base64(iv):base64(ciphertext):base64(authTag)". */
export function encryptToken(token: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${ciphertext.toString('base64')}:${tag.toString('base64')}`;
}

/** Decrypt; throws on malformed input or tampered ciphertext/authTag. */
export function decryptToken(payload: string, key: Buffer): string {
  const parts = payload.split(':');
  if (parts.length !== 3) throw new Error('Malformed encrypted token');
  const [iv, ciphertext, tag] = parts.map((p) => Buffer.from(p, 'base64'));
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

/** "ghp_…abcd"-style display hint; never reveals more than the last 4 chars. */
export function maskToken(token: string): string {
  const prefix = token.startsWith('github_pat_')
    ? 'github_pat_'
    : token.slice(0, Math.min(4, token.length));
  return `${prefix}…${token.slice(-4)}`;
}
