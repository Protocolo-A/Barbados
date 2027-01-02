'use client';

import { useEffect, useState } from 'react';

export default function HomeMediaSlot({
slot,
fallbackSrc = '',
fallbackType = 'image',
alt = '',
className = '',
strictAdminOnly = false,
}) {
const [media, setMedia] = useState(null);
const [loaded, setLoaded] = useState(true);
const [ready, setReady] = useState(false);

useEffect(() => {
let active = true;
setReady(false);

const safety = setTimeout(() => {
  if (active) setReady(true);
}, 2000);

fetch(`/api/media?slot=${encodeURIComponent(slot)}`, { cache: 'no-store' })
  .then((res) => (res.ok ? res.json() : null))
  .then((data) => {
    if (!active) return;
    const metaItem = data?.mediaMeta?.[slot];
    const mediaUrl = data?.media?.[slot];
    const item = Array.isArray(data)
      ? data.find((d) => d.slot === slot)
      : metaItem || (mediaUrl ? { url: mediaUrl, kind: 'image' } : data?.item || data?.[slot]);

    if (item?.url) {
      setMedia({ url: String(item.url).trim(), type: item.kind || item.type || 'image' });
    } else {
      setMedia(null);
    }
    setLoaded(true);
  })
  .catch(() => {
    if (active) {
      setMedia(null);
      setLoaded(true);
    }
  });

return () => {
  active = false;
  clearTimeout(safety);
};
}, [slot]);

if (!loaded) return null;

const src = media?.url || (strictAdminOnly ? '' : fallbackSrc);
if (!src) return null;

const type = media?.type || fallbackType;
const isVideo = type === 'video' || /\.(mp4|webm|ogg)(\?.*)?$/i.test(src);
const style = {
opacity: ready ? 1 : 0,
transition: 'opacity 0.35s ease',
};

return isVideo ? (
<video
  src={src}
  className={className}
  style={style}
  autoPlay
  muted
  loop
  playsInline
  onLoadedData={() => setReady(true)}
  onError={() => setReady(true)}
/>
) : (
/* eslint-disable-next-line @next/next/no-img-element */
<img
  src={src}
  alt={alt}
  className={className}
  style={style}
  onLoad={() => setReady(true)}
  onError={() => setReady(true)}
/>
);
}
