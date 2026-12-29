'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function DeviceTracker() {
  const pathname = usePathname();
  useEffect(() => {
    let fingerprint = localStorage.getItem('barbados_device_id');
    if (!fingerprint) {
      fingerprint = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem('barbados_device_id', fingerprint);
    }
    fetch('/api/devices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fingerprint, label: navigator.userAgent.slice(0, 90) }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
  return null;
}
