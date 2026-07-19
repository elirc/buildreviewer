import { decryptToken, deriveKey, encryptToken, maskToken } from './crypto';

describe('token crypto', () => {
  const key = deriveKey('a-test-secret-of-decent-length');

  it('round-trips a token', () => {
    const token = 'ghp_abcDEF1234567890abcDEF1234567890abcd';
    const encrypted = encryptToken(token, key);
    expect(encrypted).not.toContain(token);
    expect(encrypted.split(':')).toHaveLength(3);
    expect(decryptToken(encrypted, key)).toBe(token);
  });

  it('produces different ciphertexts per call (random IV)', () => {
    const token = 'github_pat_11AAAA_secretsecretsecret';
    expect(encryptToken(token, key)).not.toBe(encryptToken(token, key));
  });

  it('throws on tampered ciphertext (authTag mismatch)', () => {
    const encrypted = encryptToken('ghp_tamperme1234', key);
    const [iv, ct, tag] = encrypted.split(':');
    const flipped = Buffer.from(ct, 'base64');
    flipped[0] ^= 0xff;
    const tampered = `${iv}:${flipped.toString('base64')}:${tag}`;
    expect(() => decryptToken(tampered, key)).toThrow();
  });

  it('throws on tampered authTag', () => {
    const encrypted = encryptToken('ghp_tamperme1234', key);
    const [iv, ct, tag] = encrypted.split(':');
    const badTag = Buffer.from(tag, 'base64');
    badTag[0] ^= 0x01;
    expect(() => decryptToken(`${iv}:${ct}:${badTag.toString('base64')}`, key)).toThrow();
  });

  it('throws on malformed payloads', () => {
    expect(() => decryptToken('not-an-encrypted-token', key)).toThrow();
  });

  it('rejects decryption with the wrong key', () => {
    const encrypted = encryptToken('ghp_secret', key);
    expect(() => decryptToken(encrypted, deriveKey('a-different-secret-entirely'))).toThrow();
  });

  it('masks tokens to a safe display hint', () => {
    expect(maskToken('ghp_abcdefghij1234')).toBe('ghp_…1234');
    expect(maskToken('github_pat_11A_xyzzy9876')).toBe('github_pat_…9876');
  });
});
