import { createCipheriv, createDecipheriv, createHash, createPublicKey, randomBytes, sign, type KeyObject } from 'node:crypto';

export function secretHash(secret: string) {
  return createHash('sha256').update(secret).digest();
}

export function seal(value: unknown, key: Buffer, context: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(context));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]);
}

export function unseal(box: Buffer, key: Buffer, context: string): unknown {
  const cipher = createDecipheriv('aes-256-gcm', key, box.subarray(0, 12));
  cipher.setAAD(Buffer.from(context));
  cipher.setAuthTag(box.subarray(12, 28));
  return JSON.parse(Buffer.concat([cipher.update(box.subarray(28)), cipher.final()]).toString('utf8'));
}

export function offlineGrant(key: KeyObject, origin: string, account: string, session: string, expiresAt: number) {
  const expiration = Math.min(Math.floor(expiresAt / 1000), Math.floor(Date.now() / 1000) + 86_400);
  const payload = Buffer.from(JSON.stringify({ version: 1, origin, account, session, expiration })).toString('base64url');
  const signature = sign('sha256', Buffer.from(payload), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return { grant: `${payload}.${signature}`, publicKey: createPublicKey(key).export({ format: 'jwk' }) };
}
