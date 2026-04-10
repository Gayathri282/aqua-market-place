'use client';

import { X, Star, SlidersHorizontal } from 'lucide-react';
import { MIN_RADIUS_METERS, MAX_RADIUS_METERS } from '@/lib/constants';

interface FilterPanelProps {
  radius: number;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  onRadiusChange: (value: number) => void;
  onMinPriceChange: (value?: number) => void;
  onMaxPriceChange: (value?: number) => void;
  onMinRatingChange: (value?: number) => void;
  onClose: () => void;
}

const RATING_OPTIONS = [
  { value: 0, label: 'Any' },
  { value: 3, label: '3+' },
  { value: 4, label: '4+' },
  { value: 5, label: '5' },
];

export function FilterPanel({
  radius,
  minPrice,
  maxPrice,
  minRating,
  onRadiusChange,
  onMinPriceChange,
  onMaxPriceChange,
  onMinRatingChange,
  onClose,
}: FilterPanelProps) {
  const radiusKm = radius / 1000;

  return (
    <div className="aqua-card p-4">
      <div className="mb-4 flex items-center justify-between">
        <p className="inline-flex items-center gap-2 text-sm font-bold text-slate-700">
          <SlidersHorizontal size={15} className="text-aqua-700" />
          Filters
        </p>
        <button
          onClick={onClose}
          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500"
        >
          <X size={14} />
          Close
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wide text-slate-500">Distance</label>
            <span className="rounded-full bg-aqua-100 px-2 py-0.5 text-sm font-bold text-aqua-700">{radiusKm} km</span>
          </div>
          <input
            type="range"
            min={MIN_RADIUS_METERS}
            max={MAX_RADIUS_METERS}
            step={500}
            value={radius}
            onChange={(event) => onRadiusChange(Number(event.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-aqua-600"
          />
          <div className="mt-1 flex justify-between text-[11px] text-slate-400">
            <span>1 km</span>
            <span>20 km</span>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Price range (Rs)</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Min"
              value={minPrice ?? ''}
              onChange={(event) => onMinPriceChange(event.target.value ? Number(event.target.value) : undefined)}
              className="input"
            />
            <input
              type="number"
              placeholder="Max"
              value={maxPrice ?? ''}
              onChange={(event) => onMaxPriceChange(event.target.value ? Number(event.target.value) : undefined)}
              className="input"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Minimum rating</label>
          <div className="grid grid-cols-4 gap-2">
            {RATING_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => onMinRatingChange(value === 0 ? undefined : value)}
                className={`inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border text-sm font-bold transition-colors ${
                  (minRating ?? 0) === value
                    ? 'border-aqua-600 bg-aqua-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {value > 0 && <Star size={11} className="fill-current" />}
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
