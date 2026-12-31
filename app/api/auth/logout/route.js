import { clearSession } from '@/lib/auth';
import { json, sameOrigin, error } from '@/lib/http';
export async function POST(request) { if (!sameOrigin(request)) return error('Origen no permitido.', 403); await clearSession(); return json({ ok: true }); }
