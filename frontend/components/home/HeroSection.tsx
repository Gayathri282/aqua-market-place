'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Search, Sparkles, ShieldCheck, Clock3 } from 'lucide-react';

export function HeroSection() {
  const router = useRouter();
  const [locating, setLocating] = useState(false);

  function goToCategoryWithLocation() {
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        router.push(`/aquarium?lat=${coords.latitude}&lng=${coords.longitude}`);
      },
      () => {
        setLocating(false);
        router.push('/aquarium');
      }
    );
  }

  return (
    <section className="px-4 pt-8 pb-5 sm:px-5 sm:pt-10">
      <div className="mx-auto max-w-5xl">
        <div className="aqua-card relative overflow-hidden p-5 sm:p-7 md:p-8">
          <div className="absolute -right-12 -top-14 h-40 w-40 rounded-full bg-white/50" />
          <div className="absolute -bottom-20 -left-10 h-36 w-36 rounded-full bg-aqua-200/70" />
          <div className="absolute right-6 top-6 hidden items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-aqua-700 sm:inline-flex">
            <Sparkles size={12} />
            New listings every day
          </div>

          <p className="mb-2 inline-flex rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-aqua-700">
            AquaMarket
          </p>

          <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-3xl md:max-w-2xl md:text-4xl">
            Buy Fresh Fish Nearby
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
            Simple local marketplace for aquarium, sea, and river fish. Browse quickly, compare prices, and contact vendors near you.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2 text-xs font-semibold text-slate-600 sm:grid-cols-3 sm:text-sm">
            <span className="inline-flex items-center gap-1 rounded-xl bg-white/90 px-3 py-2">
              <ShieldCheck size={14} className="text-aqua-700" />
              Trusted vendors
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-white/90 px-3 py-2">
              <Clock3 size={14} className="text-aqua-700" />
              Quick replies
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-white/90 px-3 py-2">
              <MapPin size={14} className="text-aqua-700" />
              Nearby options
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={goToCategoryWithLocation}
              disabled={locating}
              className="btn-dark w-full justify-center text-sm md:text-base"
            >
              <MapPin size={16} />
              {locating ? 'Finding your location...' : 'Use my location'}
            </button>

            <button
              onClick={() => router.push('/aquarium')}
              className="btn-light w-full justify-center text-sm md:text-base"
            >
              <Search size={16} />
              Browse all listings
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
