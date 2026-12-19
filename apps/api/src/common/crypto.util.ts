import * as crypto from 'crypto';

const PREFIX = 'enc:v1:';

function keyBuf(): Buffer {
  const raw = process.env.SETTINGS_ENCRYPTION_KEY || process.env.JWT_SECRET || 'nextsafar-dev-key';
  return crypto.createHash('sha256').update(raw).digest();
}

export function encryptSecret(plain: string): string {
  if (!plain) return '';
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', keyBuf(), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return PREFIX + iv.toString('base64') + ':' + c.getAuthTag().toString('base64') + ':' + enc.toString('base64');
}

export function decryptSecret(val: string): string {
  if (!val || !val.startsWith(PREFIX)) return val || '';
  try {
    const [ivB, tagB, dataB] = val.slice(PREFIX.length).split(':');
    const d = crypto.createDecipheriv('aes-256-gcm', keyBuf(), Buffer.from(ivB, 'base64'));
    d.setAuthTag(Buffer.from(tagB, 'base64'));
    return Buffer.concat([d.update(Buffer.from(dataB, 'base64')), d.final()]).toString('utf8');
  } catch {
    return '';
  }
}

export function maskSecret(val: string): string {
  const p = decryptSecret(val);
  if (!p) return '';
  return p.length <= 8 ? '****' : `${p.slice(0, 4)}…${p.slice(-4)}`;
}
