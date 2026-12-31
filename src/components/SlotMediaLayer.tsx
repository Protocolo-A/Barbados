import React from 'react';
import { MediaSlotConfig } from '../lib/mediaSlots';

interface SlotMediaLayerProps {
  slot: MediaSlotConfig;
  className?: string;
}

export const SlotMediaLayer: React.FC<SlotMediaLayerProps> = ({ slot, className = '' }) => {
  if (!slot.url) return null;

  const style: React.CSSProperties = {
    objectPosition: slot.objectPosition || 'center',
  };

  if (slot.kind === 'video') {
    return (
      <video
        className={`slot-media-layer ${className}`}
        src={slot.url}
        poster={slot.poster || undefined}
        autoPlay
        muted
        loop
        playsInline
        style={style}
      />
    );
  }

  return (
    <img
      className={`slot-media-layer ${className}`}
      src={slot.url}
      alt={slot.label}
      loading="lazy"
      style={style}
    />
  );
};
