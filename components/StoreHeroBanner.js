'use client';

import { useSearchParams } from 'next/navigation';
import SiteBanner from '@/components/SiteBanner';

export default function StoreHeroBanner() {
  const search = useSearchParams();
  const category = (search.get('categoria') || 'BARBER').toUpperCase();
  const slot = category === 'FASHION' ? 'store_fashion_hero' : 'store_barber_hero';
  const fallbackSlot = category === 'FASHION' ? 'store_barber_hero' : 'store_fashion_hero';

  return (
    <SiteBanner
      slot={slot}
      fallbackSlot={fallbackSlot}
      className="page-banner store-banner"
      eyebrow="BARBADOS SHOP"
      titleLines={[
        { text: 'Tu estilo, ' },
        { text: 'tu elección.', em: true },
      ]}
    />
  );
}
