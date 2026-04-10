'use client';

import { useEffect, useState } from 'react';
import { Search, MapPin, Loader2, CheckCircle2 } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onUseLocation: () => void;
  hasLocation: boolean;
}

export function SearchBar({ value, onChange, onUseLocation, hasLocation }: SearchBarProps) {
  const [localValue, setLocalValue] = useState(value);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => onChange(localValue), 300);
    return () => clearTimeout(timer);
  }, [localValue, onChange]);

  function handleLocationClick() {
    setLocating(true);
    onUseLocation();
    setTimeout(() => setLocating(false), 2000);
  }

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
      <label className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={localValue}
          onChange={(event) => setLocalValue(event.target.value)}
          placeholder="Search fish name"
          className="input pl-10"
        />
      </label>

      <button
        onClick={handleLocationClick}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition-colors ${
          hasLocation
            ? 'border-aqua-200 bg-aqua-100 text-aqua-700'
            : 'border-slate-200 bg-white text-slate-600'
        }`}
      >
        {locating ? (
          <Loader2 size={15} className="animate-spin" />
        ) : hasLocation ? (
          <CheckCircle2 size={15} />
        ) : (
          <MapPin size={15} />
        )}
        <span>{hasLocation ? 'Location on' : 'Use location'}</span>
      </button>
    </div>
  );
}
