'use client';
import Link from 'next/link';
import { Menu, X, UserRound } from 'lucide-react';
import { useState } from 'react';

export default function PublicHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container nav-wrap">
        <Link href="/" className="brand">
          <span
            className="brand-mark"
            style={{ width: 38, height: 38, overflow: 'hidden', borderRadius: '999px', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={process.env.NEXT_PUBLIC_LOGO_URL || '/logo-1.jpeg'}
              alt="Barbados Barber & Goods"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </span>
          <span>
            BARBADOS
            <small>BARBADOS &amp; BARBERIA</small>
          </span>
        </Link>
        <button
          type="button"
          className="mobile-toggle"
          aria-label="Abrir menÃº"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? 'nav-links open' : 'nav-links'}>
          <Link href="/">Inicio</Link>
          <Link href="/servicios">Servicios</Link>
          <Link href="/tienda?categoria=BARBER">Tienda barber</Link>
          <Link href="/tienda?categoria=FASHION">Moda y accesorios</Link>
          <Link href="/panel">Mi cuenta</Link>
          <Link href="/login" className="btn btn-outline btn-sm">
            <UserRound size={15} /> Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}
