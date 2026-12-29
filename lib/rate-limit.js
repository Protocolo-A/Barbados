// Limitador por proceso para defensa básica. En despliegue multinodo reemplázalo por Redis/Upstash.
const buckets = new Map();
export function rateLimit(key, { limit = 12, windowMs = 60_000 } = {}) {
  const now = Date.now(); const current = buckets.get(key);
  if (!current || current.resetAt <= now) { buckets.set(key, { count: 1, resetAt: now + windowMs }); return { ok: true, remaining: limit - 1 }; }
  current.count += 1;
  return { ok: current.count <= limit, remaining: Math.max(0, limit - current.count) };
}
