'use client';

import { useEffect, useState } from 'react';

const DEFAULT_MEDIA = {
  home_hero: '',
  store_barber_hero: '',
  store_fashion_hero: '',
  services_hero: '',
};

function isVideoUrl(url) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(String(url || ''));
}

export default function SiteBanner({
  slot,
  fallbackSlot,
  className = 'page-banner',
  eyebrow,
  titleLines = [],
}) {
  const [media, setMedia] = useState(DEFAULT_MEDIA);
  const [failedUrl, setFailedUrl] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/media', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d?.media) return;
        setMedia({ ...DEFAULT_MEDIA, ...d.media });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const rawUrl = media[slot] || (fallbackSlot ? media[fallbackSlot] : '') || '';
  const activeUrl = rawUrl && rawUrl !== failedUrl ? rawUrl : '';
  const hasVideo = activeUrl && isVideoUrl(activeUrl);

  return (
    <div
      className={className}
      style={
        activeUrl && !hasVideo
          ? {
              backgroundImage: `linear-gradient(120deg, rgba(16, 18, 17, 0.72), rgba(16, 18, 17, 0.42)), url("${activeUrl}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      {hasVideo ? (
        <video
          className="hero-video"
          src={activeUrl}
          autoPlay
          loop
          muted
          playsInline
          onError={() => setFailedUrl(activeUrl)}
        />
      ) : null}
      {activeUrl && !hasVideo ? (
        <img
          src={activeUrl}
          alt=""
          aria-hidden="true"
          style={{ display: 'none' }}
          onError={() => setFailedUrl(activeUrl)}
        />
      ) : null}
      <div className="container">
        {eyebrow ? <span className="eyebrow gold">{eyebrow}</span> : null}
        <h1>
          {titleLines.map((part, idx) =>
            part.em ? (
              <em key={idx}>{part.text}</em>
            ) : (
              <span key={idx}>{part.text}</span>
            )
          )}
        </h1>
      </div>
    </div>
  );
}
