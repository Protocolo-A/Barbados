import React, { useState } from 'react';
import { useMediaSlots } from '../hooks/useMediaSlots';
import { MEDIA_SLOTS_STORAGE_KEY, MediaKind, MediaSlotId } from '../lib/mediaSlots';

const SLOT_ORDER: MediaSlotId[] = [
  'hero_bg',
  'feature_services',
  'feature_store',
  'feature_details',
  'booking_banner',
];

export const AdminMediaSlotsPanel: React.FC = () => {
  const { slots, setSlotMedia, restoreDefaults } = useMediaSlots();
  const [savedMsg, setSavedMsg] = useState('');

  const handleFileUpload = (id: MediaSlotId, file?: File) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const kind: MediaKind = isVideo ? 'video' : 'image';

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setSlotMedia(id, { url: result, kind });
      setSavedMsg(`Archivo asignado a ${slots[id].label}`);
    };
    reader.readAsDataURL(file);
  };

  return (
    <section className="panel-card">
      <div className="section-headline">
        <div>
          <h2>Multimedia de la pagina principal</h2>
          <p className="muted">
            Asigna imagen o video a las tarjetas y al banner sin tocar CSS.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={restoreDefaults}>
          Restaurar por defecto
        </button>
      </div>

      {savedMsg && <p className="success-message">{savedMsg}</p>}

      <div className="service-admin-list">
        {SLOT_ORDER.map((id) => {
          const slot = slots[id];
          return (
            <div key={id} className="panel-card service-admin-item">
              <div>
                <b>{slot.label}</b>
                <div className="two-fields" style={{ marginTop: 8 }}>
                  <select
                    value={slot.kind}
                    onChange={(e) =>
                      setSlotMedia(id, { kind: e.target.value as MediaKind })
                    }
                  >
                    <option value="image">Imagen</option>
                    <option value="video">Video</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Posicion (ej. center 40%)"
                    value={slot.objectPosition || 'center'}
                    onChange={(e) =>
                      setSlotMedia(id, { objectPosition: e.target.value })
                    }
                  />
                </div>
                <input
                  type="url"
                  style={{ marginTop: 8 }}
                  placeholder="https://... o /uploads/archivo.mp4"
                  value={slot.url}
                  onChange={(e) => {
                    setSlotMedia(id, { url: e.target.value });
                    setSavedMsg(`Actualizado: ${slot.label}`);
                  }}
                />
              </div>

              <div className="actions-cell">
                <label className="btn btn-outline btn-sm">
                  Subir archivo
                  <input
                    type="file"
                    accept="image/*,video/mp4,video/webm"
                    hidden
                    onChange={(e) => handleFileUpload(id, e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSlotMedia(id, { url: '' })}
                >
                  Quitar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <small className="muted" style={{ display: 'block', marginTop: 12 }}>
        Clave local: <code>{MEDIA_SLOTS_STORAGE_KEY}</code>. Para videos pesados en produccion,
        conecta <code>handleFileUpload</code> a tu subida de archivos y guarda la URL.
      </small>
    </section>
  );
};
