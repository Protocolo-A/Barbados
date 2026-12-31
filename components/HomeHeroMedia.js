'use client';

import { useEffect, useState } from 'react';

function isVideoUrl(url) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(String(url || ''));
}

export default function HomeHeroMedia() {
  const [src, setSrc] = useState('/hero-1.mp4');

  useEffect(() => {
    let active = true;
    fetch('/api/media', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        const configured = d?.media?.home_hero;
        if (configured) setSrc(configured);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (isVideoUrl(src)) {
    return (
      <video
        className="hero-video"
        src={src}
        autoPlay
        loop
        muted
        playsInline
        onError={() => {
          if (src !== '/hero-1.mp4') setSrc('/hero-1.mp4');
        }}
      />
    );
  }

  return (
    <img
      className="hero-video"
      src={src}
      alt="Portada Barbados"
      onError={() => {
        if (src !== '/hero-1.mp4') setSrc('/hero-1.mp4');
      }}
    />
  );
}
