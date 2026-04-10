'use client';

import dynamic from 'next/dynamic';
import type { VendorGeoCollection } from '@/lib/types';

interface MapViewProps {
  userLocation: { lat: number; lng: number } | null;
  radius: number;
  category?: string;
  onVendorClick: (vendorId: string) => void;
}

// Leaflet accesses `window` on import — must be loaded client-side only
const MapInner = dynamic(() => import('./MapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-gray-100 rounded-xl flex items-center justify-center">
      <p className="text-gray-400 text-sm">Loading map…</p>
    </div>
  ),
});

export function MapView(props: MapViewProps) {
  return <MapInner {...props} />;
}
