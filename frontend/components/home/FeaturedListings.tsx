import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ListingCard } from '@/components/listings/ListingCard';
import { FISH_CATEGORIES } from '@/lib/constants';
import { API_BASE_URL } from '@/lib/api';

async function getFeaturedListings() {
  try {
    const res = await fetch(`${API_BASE_URL}/listings/featured`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return {};
    return res.json();
  } catch {
    return {};
  }
}

export async function FeaturedListings() {
  const featured = await getFeaturedListings();
  const hasAny = FISH_CATEGORIES.some((category) => (featured[category.slug] ?? []).length > 0);

  if (!hasAny) {
    return (
      <section className="px-4 py-8 text-center sm:px-5">
        <div className="mx-auto max-w-5xl">
          <div className="aqua-card p-8">
            <p className="text-sm font-semibold text-slate-600">No listings yet. New fish listings will appear here.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="px-4 pb-28 sm:px-5">
      <div className="mx-auto max-w-5xl space-y-7">
        {FISH_CATEGORIES.map((category) => {
          const listings = featured[category.slug] ?? [];
          if (listings.length === 0) return null;

          return (
            <section key={category.slug} className="aqua-card p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-ink sm:text-lg">{category.label}</h2>
                <Link
                  href={`/${category.slug}`}
                  className="inline-flex items-center gap-1 text-sm font-bold text-aqua-700"
                >
                  View all
                  <ArrowRight size={14} />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {listings.slice(0, 6).map((listing: any) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
