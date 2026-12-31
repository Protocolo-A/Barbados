import { Suspense } from 'react';
import StoreFront from '@/components/StoreFront';
import StoreHeroBanner from '@/components/StoreHeroBanner';

export default function StorePage() {
  return (
    <>
      <Suspense fallback={<div className="page-banner store-banner"><div className="container"><span className="eyebrow gold">BARBADOS SHOP</span><h1>Tu estilo, <em>tu elección.</em></h1></div></div>}>
        <StoreHeroBanner />
      </Suspense>
      <Suspense fallback={<div className="container section empty-state">Cargando tienda…</div>}>
        <StoreFront />
      </Suspense>
    </>
  );
}
