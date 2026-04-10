import { Suspense } from 'react';
import { CategoryPage } from '@/components/category/CategoryPage';

export const metadata = { title: 'Sea Fish Near You — AquaMarket' };

export default function SeaPage({
  searchParams,
}: {
  searchParams: { lat?: string; lng?: string; q?: string; minPrice?: string; maxPrice?: string; radius?: string; rating?: string; view?: string };
}) {
  return (
    <Suspense>
      <CategoryPage category="sea" label="Sea Fish" searchParams={searchParams} />
    </Suspense>
  );
}
