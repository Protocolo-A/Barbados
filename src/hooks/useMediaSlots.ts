import { useEffect, useState } from 'react';
import {
  DEFAULT_MEDIA_SLOTS,
  MEDIA_UPDATED_EVENT,
  MediaSlotConfig,
  MediaSlotId,
  readMediaSlots,
  resetMediaSlots,
  saveMediaSlot,
} from '../lib/mediaSlots';

export function useMediaSlots() {
  const [slots, setSlots] = useState<Record<MediaSlotId, MediaSlotConfig>>(() => readMediaSlots());

  useEffect(() => {
    const sync = () => setSlots(readMediaSlots());
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<Record<MediaSlotId, MediaSlotConfig>>).detail;
      setSlots(detail || readMediaSlots());
    };
    window.addEventListener('storage', sync);
    window.addEventListener(MEDIA_UPDATED_EVENT, onCustom);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(MEDIA_UPDATED_EVENT, onCustom);
    };
  }, []);

  const setSlotMedia = (id: MediaSlotId, patch: Partial<MediaSlotConfig>) => {
    const base = slots[id] ?? DEFAULT_MEDIA_SLOTS[id];
    const updated = saveMediaSlot({ ...base, ...patch, id });
    setSlots(updated);
  };

  const restoreDefaults = () => {
    setSlots(resetMediaSlots());
  };

  return { slots, setSlotMedia, restoreDefaults };
}
