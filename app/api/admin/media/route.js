import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SLOTS = new Set([
  'home_hero',
  'store_barber_hero',
  'store_fashion_hero',
  'services_hero',
  'home_card_services',
  'home_card_barber',
  'home_card_fashion',
  'home_booking_banner',
]);

const ALLOWED_MIME = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
  ['video/ogg', '.ogg'],
]);

const MAX_BYTES = Number(process.env.MEDIA_MAX_MB || 100) * 1024 * 1024;
const UPLOAD_ROOT =
  process.env.MEDIA_STORAGE_DIR || path.join(process.cwd(), 'storage', 'uploads');

function createEmptyMedia() {
  return {
    home_hero: '',
    store_barber_hero: '',
    store_fashion_hero: '',
    services_hero: '',
    home_card_services: '',
    home_card_barber: '',
    home_card_fashion: '',
    home_booking_banner: '',
  };
}

async function requireAdmin() {
  const user = await requireUser();
  if (!user || user.role !== 'ADMIN') return null;
  return user;
}

async function ensureMediaTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "SiteMedia" (
      "slot" TEXT PRIMARY KEY,
      "url" TEXT NOT NULL,
      "kind" TEXT NOT NULL DEFAULT 'image',
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);
}

async function readAllSlots() {
  await ensureMediaTable();
  const rows = await prisma.$queryRawUnsafe(
    `SELECT "slot", "url", "kind" FROM "SiteMedia"`
  );
  const media = createEmptyMedia();
  for (const row of rows || []) {
    if (SLOTS.has(row.slot)) {
      media[row.slot] = String(row.url || '').trim();
    }
  }
  return media;
}

async function upsertSlot(slot, url, kind = 'image') {
  await ensureMediaTable();
  await prisma.$executeRawUnsafe(
    `
      INSERT INTO "SiteMedia" ("slot", "url", "kind", "updatedAt")
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT ("slot")
      DO UPDATE SET "url" = EXCLUDED."url", "kind" = EXCLUDED."kind", "updatedAt" = NOW()
    `,
    slot,
    url,
    kind
  );
}

function detectExt(mime, originalName = '') {
  const cleanMime = String(mime || '').toLowerCase().split(';')[0].trim();
  if (ALLOWED_MIME.has(cleanMime)) return ALLOWED_MIME.get(cleanMime);
  const ext = path.extname(originalName).toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.ogg'].includes(ext)) {
    return ext === '.jpeg' ? '.jpg' : ext;
  }
  return null;
}

function isVideoExt(ext) {
  return ext === '.mp4' || ext === '.webm' || ext === '.ogg';
}

function withCacheBust(url, stamp) {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${stamp}`;
}

async function saveUploadedBuffer(buffer, folder, baseName, ext) {
  const safeFolder =
    folder === 'products' ? 'products' : folder === 'services' ? 'services' : 'media';
  const dir = path.join(UPLOAD_ROOT, safeFolder);
  await mkdir(dir, { recursive: true });

  const stamp = Date.now();
  const suffix = crypto.randomBytes(3).toString('hex');
  const fileName = `${baseName}-${stamp}-${suffix}${ext}`;
  await writeFile(path.join(dir, fileName), buffer);

  return {
    url: `/api/uploads/${safeFolder}/${fileName}`,
    versionedUrl: withCacheBust(`/api/uploads/${safeFolder}/${fileName}`, stamp),
  };
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return error('No autorizado.', 401);

  try {
    const media = await readAllSlots();
    return json({ media }, 200, { 'Cache-Control': 'no-store' });
  } catch (err) {
    console.error('GET /api/admin/media error:', err);
    return error('No se pudo leer la multimedia.', 500);
  }
}

export async function POST(request) {
  const admin = await requireAdmin();
  if (!admin) return error('No autorizado.', 401);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const contentType = request.headers.get('content-type') || '';

  try {
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData().catch(() => null);
      const file = formData?.get('file');
      const slot = String(formData?.get('slot') || '').trim();
      const folder = String(formData?.get('folder') || 'media').trim();

      if (!file || typeof file.arrayBuffer !== 'function') {
        return error('Debes seleccionar un archivo válido.', 422);
      }
      if (file.size <= 0 || file.size > MAX_BYTES) {
        return error('El archivo excede el límite permitido.', 413);
      }

      const ext = detectExt(file.type, file.name);
      if (!ext) {
        return error('Formato no permitido. Usa JPG, PNG, WEBP, GIF, MP4 o WEBM.', 415);
      }

      const kind = isVideoExt(ext) ? 'video' : 'image';
      if (slot && SLOTS.has(slot) && slot !== 'home_hero' && kind === 'video') {
        return error('Este espacio solo acepta imágenes.', 422);
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const baseName =
        slot && SLOTS.has(slot)
          ? slot
          : `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

      const { url, versionedUrl } = await saveUploadedBuffer(buffer, folder, baseName, ext);

      if (slot && SLOTS.has(slot)) {
        await upsertSlot(slot, versionedUrl, kind);
      }

      return json({ url: versionedUrl, rawUrl: url, kind, slot: slot || null }, 201);
    }

    const body = await request.json().catch(() => null);
    const slot = String(body?.slot || '').trim();
    const rawUrl = String(body?.url || '').trim();

    if (!rawUrl) {
      return error('Ingresa una URL o ruta válida.', 422);
    }

    if (rawUrl.startsWith('/')) {
      const kind = /\.(mp4|webm|ogg)(\?.*)?$/i.test(rawUrl) ? 'video' : 'image';
      if (slot && SLOTS.has(slot) && slot !== 'home_hero' && kind === 'video') {
        return error('Este espacio solo acepta imágenes.', 422);
      }
      const savedUrl = slot && SLOTS.has(slot) ? withCacheBust(rawUrl, Date.now()) : rawUrl;
      if (slot && SLOTS.has(slot)) {
        await upsertSlot(slot, savedUrl, kind);
      }
      return json({ url: savedUrl, kind, slot: slot || null });
    }

    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return error('URL inválida.', 422);
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return error('Solo se permiten enlaces http o https.', 422);
    }

    let finalUrl = rawUrl;
    let kind = /\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname) ? 'video' : 'image';

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(rawUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 BarbadosMediaImporter/1.0' },
      });
      clearTimeout(timer);

      if (res.ok) {
        const ext = detectExt(res.headers.get('content-type') || '', parsed.pathname);
        if (ext) {
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 0 && buf.length <= MAX_BYTES) {
            kind = isVideoExt(ext) ? 'video' : 'image';
            const baseName =
              slot && SLOTS.has(slot)
                ? slot
                : `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
            const saved = await saveUploadedBuffer(buf, 'media', baseName, ext);
            finalUrl = saved.versionedUrl;
          }
        }
      }
    } catch {
      // Si el origen bloquea descarga directa, conserva la URL validada.
    }

    if (slot && SLOTS.has(slot) && slot !== 'home_hero' && kind === 'video') {
      return error('Este espacio solo acepta imágenes.', 422);
    }

    if (slot && SLOTS.has(slot)) {
      await upsertSlot(slot, finalUrl, kind);
    }

    return json({ url: finalUrl, kind, slot: slot || null });
  } catch (err) {
    console.error('POST /api/admin/media error:', err);
    return error('No se pudo guardar el recurso.', 500);
  }
}

