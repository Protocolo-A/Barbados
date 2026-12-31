'use client';

import { useEffect, useMemo, useState } from 'react';

function normalizeImageUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (raw.startsWith('/') || /^https?:\/\//i.test(raw)) return raw;
  return '';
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
    const normalized = normalizeImageUrl(item);
    if (normalized && !clean.includes(normalized)) {
      clean.push(normalized);
    }
  }
  return clean;
}

export default function ServiceGallery({ service, selected = false }) {
  const gallery = useMemo(() => getServiceGallery(service), [service]);
  const [broken, setBroken] = useState({});
  const [activeIndex, setActiveIndex] = useState(0);

  const validGallery = useMemo(
    () => gallery.filter((url) => !broken[`${service?.id || ''}::${url}`]),
    [gallery, broken, service?.id]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [service?.id, gallery.length]);

  useEffect(() => {
    if (activeIndex >= validGallery.length && validGallery.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, validGallery.length]);

  if (!validGallery.length) return null;

  const currentIdx = Math.min(activeIndex, validGallery.length - 1);
  const src = validGallery[currentIdx];

  function setSlide(index, e) {
    if (e) e.stopPropagation();
    const total = validGallery.length;
    if (!total) return;
    setActiveIndex(((index % total) + total) % total);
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`${service?.name || 'Servicio'} - vista ${currentIdx + 1}`}
          className="service-gallery-img"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            objectPosition: 'center',
            display: 'block',
          }}
          onError={() =>
            setBroken((prev) => ({
              ...prev,
              [`${service?.id || ''}::${src}`]: true,
            }))
          }
        />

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
          {validGallery.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              aria-pressed={idx === currentIdx}
              className={`service-thumb ${idx === currentIdx ? 'active' : ''}`}
              onClick={(e) => setSlide(idx, e)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`${service?.name || 'Servicio'} miniatura ${idx + 1}`}
                onError={() =>
                  setBroken((prev) => ({
                    ...prev,
                    [`${service?.id || ''}::${url}`]: true,
                  }))
                }
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}