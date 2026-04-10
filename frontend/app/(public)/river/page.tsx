import { Suspense } from 'react';
import { CategoryPage } from '@/components/category/CategoryPage';

export const metadata = { title: 'River Fish Near You — AquaMarket' };

export default function RiverPage({
  searchParams,
}: {
  searchParams: { lat?: string; lng?: string; q?: string; minPrice?: string; maxPrice?: string; radius?: string; rating?: string; view?: string };
}) {
  return (
    <Suspense>
      <CategoryPage category="river" label="River Fish" searchParams={searchParams} />
    </Suspense>
  );
}
