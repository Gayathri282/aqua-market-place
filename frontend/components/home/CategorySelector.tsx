'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fish, Waves, Droplets } from 'lucide-react';
import { FISH_CATEGORIES } from '@/lib/constants';

export function CategorySelector() {
  const pathname = usePathname();
  const iconBySlug = {
    aquarium: Fish,
    sea: Waves,
    river: Droplets,
  } as const;

  return (
    <section className="px-4 pb-4 sm:px-5">
      <div className="mx-auto max-w-5xl">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Browse by category</p>
          <span className="text-[11px] font-semibold text-slate-500">Tap a category</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Link
            href="/"
            className={`pill flex min-h-12 items-center justify-center rounded-2xl text-sm ${
              pathname === '/' ? 'pill-active' : 'pill-inactive'
            }`}
          >
            All
          </Link>

          {FISH_CATEGORIES.map((cat) => {
            const active = pathname === `/${cat.slug}`;
            const Icon = iconBySlug[cat.slug];
            return (
              <Link
                key={cat.slug}
                href={`/${cat.slug}`}
                className={`pill flex min-h-12 items-center justify-center gap-2 rounded-2xl text-sm ${
                  active ? 'pill-active' : 'pill-inactive'
                }`}
              >
                <Icon size={15} />
                {cat.label}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
