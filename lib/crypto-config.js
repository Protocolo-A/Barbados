import crypto from 'node:crypto';

function key() {
  const value = process.env.CONFIG_ENCRYPTION_KEY;
  if (!value) throw new Error('CONFIG_ENCRYPTION_KEY no está configurada.');
  const decoded = Buffer.from(value, 'base64');
  if (decoded.length !== 32) throw new Error('CONFIG_ENCRYPTION_KEY debe ser una clave Base64 de 32 bytes.');
  return decoded;
}

export function encryptSecret(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptSecret(value) {
  const [version, iv64, tag64, data64] = String(value).split('.');
  if (version !== 'v1' || !iv64 || !tag64 || data64 === undefined) throw new Error('Formato de secreto inválido.');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(iv64, 'base64'));
  decipher.setAuthTag(Buffer.from(tag64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data64, 'base64')), decipher.final()]).toString('utf8');
}

export function encryptBuffer(plainBuffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const encrypted = Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
  return Buffer.concat([Buffer.from('BBD1'), iv, cipher.getAuthTag(), encrypted]);
}

export function decryptBuffer(encryptedBuffer) {
  if (!Buffer.isBuffer(encryptedBuffer) || encryptedBuffer.length < 32 || encryptedBuffer.subarray(0, 4).toString() !== 'BBD1') {
    throw new Error('Archivo cifrado inválido.');
  }
  const iv = encryptedBuffer.subarray(4, 16);
  const tag = encryptedBuffer.subarray(16, 32);
  const ciphertext = encryptedBuffer.subarray(32);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}
