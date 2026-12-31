import { prisma } from '@/lib/db';
import { json, error } from '@/lib/http';

export const runtime = 'nodejs';

const DEFAULT_MEDIA = {
  home_hero: '',
  store_barber_hero: '',
  store_fashion_hero: '',
  services_hero: '',
  home_card_services: '',
  home_card_barber: '',
  home_card_fashion: '',
  home_booking_banner: '',
};

export async function GET() {
  try {
    const rows = await prisma.$queryRawUnsafe(
      `SELECT "slot", "url", "kind" FROM "SiteMedia"`
    );
    const media = { ...DEFAULT_MEDIA };
    for (const row of rows || []) {
      if (row.slot in media) {
        media[row.slot] = row.url || '';
      }
    }
    return json({ media }, 200, { 'Cache-Control': 'no-store' });
  } catch (err) {
    console.error('GET /api/media error:', err);
    return error('No se pudo cargar la multimedia.', 500);
  }
}

