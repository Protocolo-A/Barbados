import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { error } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_FOLDERS = new Set(['media', 'products', 'services']);

const MIME_BY_EXT = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.gif', 'image/gif'],
  ['.mp4', 'video/mp4'],
  ['.webm', 'video/webm'],
  ['.ogg', 'video/ogg'],
]);

export async function GET(_request, { params }) {
  const { folder, filename } = await params;
  const safeFolder = String(folder || '').trim();
  const safeFile = path.basename(String(filename || '').trim());

  if (!ALLOWED_FOLDERS.has(safeFolder)) {
    return error('Archivo no encontrado.', 404);
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(safeFile)) {
    return error('Archivo no encontrado.', 404);
  }

  const ext = path.extname(safeFile).toLowerCase();
  const mime = MIME_BY_EXT.get(ext);
  if (!mime) {
    return error('Archivo no encontrado.', 404);
  }

  const uploadRoot = path.resolve(
    process.env.MEDIA_STORAGE_DIR || path.join(process.cwd(), 'storage', 'uploads')
  );
  const baseDir = path.resolve(uploadRoot, safeFolder);
  const targetPath = path.resolve(baseDir, safeFile);

  if (!targetPath.startsWith(baseDir + path.sep)) {
    return error('Archivo no encontrado.', 404);
  }

  try {
    const bytes = await readFile(targetPath);
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Content-Length': String(bytes.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return error('Archivo no encontrado.', 404);
  }
}