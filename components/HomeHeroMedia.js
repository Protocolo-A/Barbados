'use client';

import { useEffect, useState } from 'react';

function isVideoUrl(url) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(String(url || ''));
}

export default function HomeHeroMedia() {
  const [src, setSrc] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    setReady(false);

    const safety = setTimeout(() => {
      if (active) setReady(true);
    }, 2200);

    fetch('/api/media', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        const configured = String(d?.media?.home_hero || '').trim();
        if (configured) {
          setSrc(configured);
        } else {
          setSrc('');
          setReady(true);
        }
      })
      .catch(() => {
        if (active) {
          setSrc('');
          setReady(true);
        }
      });

    return () => {
      active = false;
      clearTimeout(safety);
    };
  }, []);

  if (!src) return null;

  const mediaStyle = {
    opacity: ready ? 1 : 0,
    transform: ready ? 'scale(1)' : 'scale(1.02)',
    transition: 'opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
  };

  if (isVideoUrl(src)) {
    return (
      <video
        className="hero-video"
        src={src}
        style={mediaStyle}
        autoPlay
        loop
        muted
        playsInline
        onLoadedData={() => setReady(true)}
        onError={() => {
          setSrc('');
          setReady(true);
        }}
      />
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      className="hero-video"
      src={src}
      alt="Portada Barbados"
      style={mediaStyle}
      onLoad={() => setReady(true)}
      onError={() => {
        setSrc('');
        setReady(true);
      }}
    />
  );
}
