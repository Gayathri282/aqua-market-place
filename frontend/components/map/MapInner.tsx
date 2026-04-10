'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Circle,
  Popup,
  useMap,
} from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';
import Link from 'next/link';
import { Star } from 'lucide-react';
import type { VendorGeoFeature, VendorGeoCollection } from '@/lib/types';
import { DEFAULT_MAP_ZOOM } from '@/lib/constants';

interface MapInnerProps {
  userLocation: { lat: number; lng: number } | null;
  radius: number;
  category?: string;
  onVendorClick: (vendorId: string) => void;
}

// Sub-component: flies to user location when it changes
function FlyToLocation({ location }: { location: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (location) {
      map.flyTo([location.lat, location.lng], DEFAULT_MAP_ZOOM, { animate: true, duration: 1 });
    }
  }, [location, map]);
  return null;
}

export default function MapInner({ userLocation, radius, category, onVendorClick }: MapInnerProps) {
  const [vendors, setVendors] = useState<VendorGeoFeature[]>([]);

  const fetchVendors = useCallback(async () => {
    if (!userLocation) return;
    const params = new URLSearchParams({
      lat: String(userLocation.lat),
      lng: String(userLocation.lng),
      radius: String(radius),
      ...(category ? { category } : {}),
    });
    const res = await fetch(`/api/map/vendors?${params}`);
    if (!res.ok) return;
    const data: VendorGeoCollection = await res.json();
    setVendors(data.features);
  }, [userLocation, radius, category]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  // Default center: Chennai, India — overridden by FlyToLocation
  const center: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [13.0827, 80.2707];

  return (
    <MapContainer
      center={center}
      zoom={DEFAULT_MAP_ZOOM}
      className="w-full h-full rounded-xl"
      zoomControl={true}
    >
      {/* OpenStreetMap tiles — free, no API key */}
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />

      {/* Fly to user location when it changes */}
      <FlyToLocation location={userLocation} />

      {/* Radius circle around user */}
      {userLocation && (
        <Circle
          center={[userLocation.lat, userLocation.lng]}
          radius={radius}
          pathOptions={{ color: '#0891b2', fillColor: '#0891b2', fillOpacity: 0.07, weight: 1.5, dashArray: '6 4' }}
        />
      )}

      {/* User location dot */}
      {userLocation && (
        <CircleMarker
          center={[userLocation.lat, userLocation.lng]}
          radius={8}
          pathOptions={{ color: '#fff', fillColor: '#0891b2', fillOpacity: 1, weight: 2 }}
        />
      )}

      {/* Vendor pins — clustered */}
      <MarkerClusterGroup
        chunkedLoading
        maxClusterRadius={60}
      >
        {vendors.map((feature) => {
          const [lng, lat] = feature.geometry.coordinates;
          const { vendorId, shopName, avgRating, activeListings, distance } = feature.properties;
          const isHighRated = avgRating >= 4;

          return (
            <CircleMarker
              key={vendorId}
              center={[lat, lng]}
              radius={14}
              pathOptions={{
                color: '#fff',
                fillColor: isHighRated ? '#059669' : '#0891b2',
                fillOpacity: 0.9,
                weight: 2,
              }}
              eventHandlers={{ click: () => onVendorClick(vendorId) }}
            >
              <Popup>
                <div className="min-w-[180px]">
                  <p className="font-semibold text-gray-900 text-sm mb-1">{shopName}</p>
                  <div className="flex items-center gap-1 mb-1">
                    <Star size={11} className="fill-amber-400 text-amber-400" />
                    <span className="text-xs text-gray-600">{avgRating.toFixed(1)}</span>
                  </div>
                  <p className="text-xs text-gray-500 mb-2">
                    {activeListings} active listing{activeListings !== 1 ? 's' : ''} ·{' '}
                    {distance < 1000 ? `${distance}m` : `${(distance / 1000).toFixed(1)}km`} away
                  </p>
                  <Link
                    href={`/vendors/${vendorId}`}
                    className="inline-block bg-cyan-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-cyan-500 transition-colors"
                  >
                    View Shop →
                  </Link>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MarkerClusterGroup>
    </MapContainer>
  );
}
