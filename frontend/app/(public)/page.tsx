import { Suspense } from 'react';
import { HeroSection } from '@/components/home/HeroSection';
import { CategorySelector } from '@/components/home/CategorySelector';
import { FeaturedListings } from '@/components/home/FeaturedListings';

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden pb-24">
      <div className="pointer-events-none absolute left-1/2 top-0 h-56 w-[32rem] -translate-x-1/2 rounded-full bg-white/35 blur-3xl" />
      <HeroSection />
      <CategorySelector />
      <Suspense fallback={<FeaturedListingsSkeleton />}>
        <FeaturedListings />
      </Suspense>
    </main>
  );
}

function FeaturedListingsSkeleton() {
  return (
    <div className="px-4 pb-24 sm:px-5">
      <div className="mx-auto max-w-5xl space-y-7">
        {['Aquarium', 'Sea', 'River'].map((label) => (
          <section key={label} className="aqua-card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="h-5 w-36 skeleton" />
              <div className="h-4 w-16 skeleton" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="aqua-card overflow-hidden">
                  <div className="aspect-[16/10] skeleton" />
                  <div className="space-y-2 p-4">
                    <div className="h-4 w-2/3 skeleton" />
                    <div className="h-3 w-1/2 skeleton" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
