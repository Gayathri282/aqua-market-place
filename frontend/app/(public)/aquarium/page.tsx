import { Suspense } from 'react';
import { CategoryPage } from '@/components/category/CategoryPage';

export const metadata = { title: 'Aquarium Fish Near You — AquaMarket' };

export default function AquariumPage({
  searchParams,
}: {
  searchParams: { lat?: string; lng?: string; q?: string; minPrice?: string; maxPrice?: string; radius?: string; rating?: string; view?: string };
}) {
  return (
    <Suspense>
      <CategoryPage category="aquarium" label="Aquarium Fish" searchParams={searchParams} />
    </Suspense>
  );
}
