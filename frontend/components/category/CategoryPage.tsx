'use client';

import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LayoutGrid, Map, SlidersHorizontal, ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { ListingCard } from '@/components/listings/ListingCard';
import { MapView } from '@/components/map/MapView';
import { FilterPanel } from './FilterPanel';
import { SearchBar } from './SearchBar';
import { DEFAULT_RADIUS_METERS } from '@/lib/constants';
import type { FishCategory } from '@/lib/types';

interface CategoryPageProps {
  category: FishCategory;
  label: string;
  searchParams: {
    lat?: string;
    lng?: string;
    q?: string;
    minPrice?: string;
    maxPrice?: string;
    radius?: string;
    rating?: string;
    view?: string;
  };
}

function ListingSkeleton() {
  return (
    <div className="aqua-card overflow-hidden">
      <div className="aspect-[16/10] skeleton" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-2/3 skeleton rounded-lg" />
        <div className="h-3 w-1/2 skeleton rounded-lg" />
      </div>
    </div>
  );
}

export function CategoryPage({ category, label, searchParams }: CategoryPageProps) {
  const [view, setView] = useState<'list' | 'map'>(searchParams.view === 'map' ? 'map' : 'list');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [query, setQuery] = useState(searchParams.q ?? '');
  const [radius, setRadius] = useState(Number(searchParams.radius ?? DEFAULT_RADIUS_METERS));
  const [minPrice, setMinPrice] = useState(searchParams.minPrice ? Number(searchParams.minPrice) : undefined);
  const [maxPrice, setMaxPrice] = useState(searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined);
  const [minRating, setMinRating] = useState(searchParams.rating ? Number(searchParams.rating) : undefined);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(
    searchParams.lat && searchParams.lng
      ? { lat: Number(searchParams.lat), lng: Number(searchParams.lng) }
      : null
  );

  const params = new URLSearchParams({
    category,
    ...(query ? { q: query } : {}),
    ...(userLocation
      ? { lat: String(userLocation.lat), lng: String(userLocation.lng), radius: String(radius) }
      : {}),
    ...(minPrice !== undefined ? { minPrice: String(minPrice) } : {}),
    ...(maxPrice !== undefined ? { maxPrice: String(maxPrice) } : {}),
    ...(minRating !== undefined ? { minRating: String(minRating) } : {}),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['listings', category, query, userLocation, radius, minPrice, maxPrice, minRating],
    queryFn: () => fetch(`/api/listings?${params}`).then((response) => response.json()),
  });

  function useMyLocation() {
    navigator.geolocation.getCurrentPosition((position) => {
      setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
    });
  }

  const handleVendorClick = useCallback((vendorId: string) => {
    window.location.href = `/vendors/${vendorId}`;
  }, []);

  const listings = data?.data ?? [];
  const hasFilters = minPrice !== undefined || maxPrice !== undefined || minRating !== undefined;

  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-5 sm:pt-6">
        <header className="mb-4">
          <div className="mb-3 flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white"
            >
              <ChevronLeft size={18} className="text-ink" />
            </Link>
            <h1 className="text-xl font-extrabold text-ink">{label}</h1>
          </div>

          <SearchBar value={query} onChange={setQuery} onUseLocation={useMyLocation} hasLocation={!!userLocation} />

          <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-between">
            <button
              onClick={() => setFiltersOpen((current) => !current)}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-bold transition-colors ${
                filtersOpen || hasFilters
                  ? 'border-aqua-600 bg-aqua-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <SlidersHorizontal size={15} />
              Filters
            </button>

            <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1">
              <button
                onClick={() => setView('list')}
                className={`inline-flex min-h-9 items-center gap-1 rounded-xl px-3 text-sm font-bold ${
                  view === 'list' ? 'bg-aqua-600 text-white' : 'text-slate-600'
                }`}
              >
                <LayoutGrid size={14} />
                List
              </button>
              <button
                onClick={() => setView('map')}
                className={`inline-flex min-h-9 items-center gap-1 rounded-xl px-3 text-sm font-bold ${
                  view === 'map' ? 'bg-aqua-600 text-white' : 'text-slate-600'
                }`}
              >
                <Map size={14} />
                Map
              </button>
            </div>
          </div>

          {filtersOpen && (
            <div className="mt-3">
              <FilterPanel
                radius={radius}
                minPrice={minPrice}
                maxPrice={maxPrice}
                minRating={minRating}
                onRadiusChange={setRadius}
                onMinPriceChange={setMinPrice}
                onMaxPriceChange={setMaxPrice}
                onMinRatingChange={setMinRating}
                onClose={() => setFiltersOpen(false)}
              />
            </div>
          )}
        </header>

        {view === 'map' ? (
          <div className="aqua-card h-[62vh] min-h-[380px] overflow-hidden">
            <MapView userLocation={userLocation} radius={radius} category={category} onVendorClick={handleVendorClick} />
          </div>
        ) : (
          <section>
            <p className="mb-3 text-sm font-medium text-slate-600">
              {isLoading
                ? 'Searching listings...'
                : listings.length > 0
                  ? `${listings.length} listing${listings.length !== 1 ? 's' : ''} found`
                  : 'No listings found'}
            </p>

            {isLoading ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <ListingSkeleton key={index} />
                ))}
              </div>
            ) : listings.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {listings.map((listing: any) => (
                  <ListingCard
                    key={listing.id ?? listing.listing?.id}
                    listing={listing.listing ?? listing}
                    showDistance={!!userLocation}
                  />
                ))}
              </div>
            ) : (
              <div className="aqua-card p-10 text-center">
                <h3 className="text-lg font-extrabold text-ink">No matching listings</h3>
                <p className="mt-1 text-sm text-slate-600">Try a bigger radius or clear filters.</p>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
