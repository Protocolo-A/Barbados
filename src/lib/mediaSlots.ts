export type MediaSlotId =
  | 'hero_bg'
  | 'feature_services'
  | 'feature_store'
  | 'feature_details'
  | 'booking_banner';

export type MediaKind = 'image' | 'video';

export interface MediaSlotConfig {
  id: MediaSlotId;
  label: string;
  kind: MediaKind;
  url: string;
  poster?: string;
  objectPosition?: string;
}

export const MEDIA_SLOTS_STORAGE_KEY = 'barbados_media_slots_v1';
export const MEDIA_UPDATED_EVENT = 'barbados:media-updated';

export const DEFAULT_MEDIA_SLOTS: Record<MediaSlotId, MediaSlotConfig> = {
  hero_bg: {
    id: 'hero_bg',
    label: 'Hero principal (Barbados)',
    kind: 'video',
    url: '/public/hero-1.mp4',
    objectPosition: 'center 43%',
  },
  feature_services: {
    id: 'feature_services',
    label: 'Tarjeta 1 · Reserva tu próximo servicio',
    kind: 'image',
    url: '',
    objectPosition: 'center',
  },
  feature_store: {
    id: 'feature_store',
    label: 'Tarjeta 2 · Productos para tu mejor versión',
    kind: 'image',
    url: '',
    objectPosition: 'center',
  },
  feature_details: {
    id: 'feature_details',
    label: 'Tarjeta 3 · Detalles que hacen la diferencia',
    kind: 'image',
    url: '',
    objectPosition: 'center',
  },
  booking_banner: {
    id: 'booking_banner',
    label: 'Banner inferior · Un buen corte empieza con una cita',
    kind: 'image',
    url: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1800&q=80',
    objectPosition: 'center 48%',
  },
};

export function readMediaSlots(): Record<MediaSlotId, MediaSlotConfig> {
  if (typeof window === 'undefined') return DEFAULT_MEDIA_SLOTS;
  try {
    const raw = window.localStorage.getItem(MEDIA_SLOTS_STORAGE_KEY);
    if (!raw) return DEFAULT_MEDIA_SLOTS;
    const parsed = JSON.parse(raw) as Partial<Record<MediaSlotId, Partial<MediaSlotConfig>>>;
    return {
      hero_bg: { ...DEFAULT_MEDIA_SLOTS.hero_bg, ...parsed.hero_bg },
      feature_services: { ...DEFAULT_MEDIA_SLOTS.feature_services, ...parsed.feature_services },
      feature_store: { ...DEFAULT_MEDIA_SLOTS.feature_store, ...parsed.feature_store },
      feature_details: { ...DEFAULT_MEDIA_SLOTS.feature_details, ...parsed.feature_details },
      booking_banner: { ...DEFAULT_MEDIA_SLOTS.booking_banner, ...parsed.booking_banner },
    };
  } catch {
    return DEFAULT_MEDIA_SLOTS;
  }
}

export function saveMediaSlot(slot: MediaSlotConfig): Record<MediaSlotId, MediaSlotConfig> {
  const current = readMediaSlots();
  const next = { ...current, [slot.id]: slot };
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(MEDIA_SLOTS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(MEDIA_UPDATED_EVENT, { detail: next }));
  }
  return next;
}

export function resetMediaSlots(): Record<MediaSlotId, MediaSlotConfig> {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(MEDIA_SLOTS_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(MEDIA_UPDATED_EVENT, { detail: DEFAULT_MEDIA_SLOTS }));
  }
  return DEFAULT_MEDIA_SLOTS;
}
