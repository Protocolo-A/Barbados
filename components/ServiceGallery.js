'use client';

import { useMemo, useState } from 'react';

function normalizeMediaUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (
    raw.startsWith('/') ||
    /^https?:\/\//i.test(raw) ||
    /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(raw)
  ) {
    return raw;
  }
  return '';
}

function isVideoUrl(url) {
  return /\.(mp4|webm|ogg)(\?|#|$)/i.test(String(url || ''));
}

function getServiceGallery(service) {
  const rawList =
    Array.isArray(service?.galleryUrls) && service.galleryUrls.length > 0
      ? service.galleryUrls
      : service?.imageUrl
        ? [service.imageUrl]
        : [];

  const clean = [];
  for (const item of rawList) {
    const url = typeof item === 'string' ? item : item?.url;
    const normalized = normalizeMediaUrl(url);
    if (normalized && !clean.some((entry) => entry.url === normalized)) {
      const explicitType = typeof item === 'object' ? item?.type : null;
      const type = explicitType === 'video' || isVideoUrl(normalized) ? 'video' : 'image';
      clean.push({ url: normalized, type });
    }
  }
  return clean;
}

export default function ServiceGallery({ service, selected = false }) {
  const serviceKey = String(service?.id || service?.name || '');
  const gallery = useMemo(() => getServiceGallery(service), [service]);
  const [broken, setBroken] = useState({});
  const [slideState, setSlideState] = useState({ key: serviceKey, index: 0 });

  const validGallery = useMemo(
    () => gallery.filter((item) => !broken[`${serviceKey}::${item.url}`]),
    [gallery, broken, serviceKey]
  );

  if (!validGallery.length) return null;

  const activeIndex = slideState.key === serviceKey ? slideState.index : 0;
  const currentIdx = Math.min(Math.max(activeIndex, 0), validGallery.length - 1);
  const current = validGallery[currentIdx];

  function setSlide(index, e) {
    if (e) e.stopPropagation();
    const total = validGallery.length;
    if (!total) return;
    const nextIndex = ((index % total) + total) % total;
    setSlideState({ key: serviceKey, index: nextIndex });
  }

  function markBroken(url) {
    setBroken((prev) => ({
      ...prev,
      [`${serviceKey}::${url}`]: true,
    }));
    setSlideState({ key: serviceKey, index: 0 });
  }

  return (
    <div
      className={`service-gallery-wrap ${selected ? 'is-selected' : ''}`}
      style={{ marginBottom: 10 }}
    >
      <div
        className="service-photo-box service-media-frame"
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '4 / 3',
          borderRadius: 10,
          overflow: 'hidden',
          background: '#f4f1ea',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {current.type === 'video' ? (
          <video
            src={current.url}
            className="service-gallery-img"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              objectPosition: 'center',
              display: 'block',
            }}
            autoPlay
            muted
            loop
            playsInline
            onError={() => markBroken(current.url)}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.url}
            alt={`${service?.name || 'Servicio'} - vista ${currentIdx + 1}`}
            className="service-gallery-img"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              objectPosition: 'center',
              display: 'block',
            }}
            onError={() => markBroken(current.url)}
          />
        )}

        {validGallery.length > 1 && (
          <>
            <button
              type="button"
              className="service-gallery-nav prev"
              aria-label="Vista anterior del corte"
              onClick={(e) => setSlide(currentIdx - 1, e)}
            >
              ‹
            </button>
            <button
              type="button"
              className="service-gallery-nav next"
              aria-label="Siguiente vista del corte"
              onClick={(e) => setSlide(currentIdx + 1, e)}
            >
              ›
            </button>
            <span className="service-gallery-counter">
              {currentIdx + 1}/{validGallery.length}
            </span>
          </>
        )}
      </div>

      {validGallery.length > 1 && (
        <div
          className="service-thumbs"
          role="group"
          aria-label={`Vistas de ${service?.name || 'servicio'}`}
        >
          {validGallery.map((item, idx) => (
            <button
              key={`${item.url}-${idx}`}
              type="button"
              aria-pressed={idx === currentIdx}
              className={`service-thumb ${idx === currentIdx ? 'active' : ''}`}
              onClick={(e) => setSlide(idx, e)}
            >
              {item.type === 'video' ? (
                <video
                  src={item.url}
                  muted
                  playsInline
                  preload="metadata"
                  onError={() => markBroken(item.url)}
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt={`${service?.name || 'Servicio'} miniatura ${idx + 1}`}
                  onError={() => markBroken(item.url)}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}