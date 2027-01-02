'use client';

import { useEffect, useState } from 'react';

export default function HomeMediaSlot({
  slot,
  fallbackSrc = '',
  fallbackType = 'image',
  alt = '',
  className = '',
}) {
  const [media, setMedia] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/media?slot=${encodeURIComponent(slot)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const metaItem = data.mediaMeta?.[slot];
        const mediaUrl = data.media?.[slot];
        const item = Array.isArray(data)
          ? data.find((d) => d.slot === slot)
          : metaItem || (mediaUrl ? { url: mediaUrl, type: 'image' } : data.item || data[slot]);
        if (item?.url) {
          setMedia({ url: item.url, type: item.kind || item.type || 'image' });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [slot]);

  const src = media?.url || fallbackSrc;
  const type = media?.type || fallbackType;

  if (!src) return null;

  if (type === 'video' || /\.(mp4|webm|ogg)(\?.*)?$/i.test(src)) {
    return (
      <video
        src={src}
        className={className}
        autoPlay
        muted
        loop
        playsInline
      />
    );
  }

  return <img src={src} alt={alt} className={className} />;
}
