'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

export default function BrandRouteLoader() {
  const pathname = usePathname();
  const firstMount = useRef(true);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const showDuration = firstMount.current ? 750 : 480;
    firstMount.current = false;
    setVisible(true);

    const timer = setTimeout(() => {
      setVisible(false);
    }, showDuration);

    return () => clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e) => {
      const anchor = e.target.closest('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (!href.startsWith('/') || href.startsWith('/#')) return;
      if (anchor.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      setVisible(true);
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  if (!visible) return null;

  return (
    <div className="route-loader-screen" role="status" aria-live="polite" aria-label="Cargando Barbados">
      <div className="route-loader-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/barbados-loader.png" alt="Barbados" className="route-loader-logo" />
        <span>BARBADOS</span>
        <small>Cargando vista...</small>
      </div>
    </div>
  );
}
