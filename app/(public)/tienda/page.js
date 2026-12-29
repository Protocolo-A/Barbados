import { Suspense } from 'react';
import StoreFront from '@/components/StoreFront';
export default function StorePage(){return <><div className="page-banner store-banner"><div className="container"><span className="eyebrow gold">BARBADOS SHOP</span><h1>Tu estilo,<br/><em>tu elección.</em></h1></div></div><Suspense fallback={<div className="container section empty-state">Cargando tienda…</div>}><StoreFront/></Suspense></>;}
