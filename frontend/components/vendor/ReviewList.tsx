'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Star, ChevronDown, MessageSquare } from 'lucide-react';
import type { Review } from '@/lib/types';

export function ReviewList({ vendorId }: { vendorId: string }) {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['reviews', vendorId, page],
    queryFn: () =>
      fetch(`/api/vendors/${vendorId}/reviews?page=${page}&limit=10`).then((response) => response.json()),
  });

  const reviews: Review[] = data?.data ?? [];
  const hasMore = data?.hasMore ?? false;

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-24 rounded-2xl skeleton" />
        ))}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="aqua-card py-12 text-center">
        <MessageSquare size={32} className="mx-auto mb-3 text-slate-300" />
        <p className="font-semibold text-slate-700">No reviews yet</p>
        <p className="mt-1 text-sm text-slate-500">Be the first to leave feedback.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reviews.map((review) => (
        <article key={review.id} className="rounded-2xl border border-aqua-100 bg-white p-4">
          <div className="mb-2 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-aqua-600 text-sm font-bold text-white">
                {review.reviewer?.name?.[0]?.toUpperCase() ?? '?'}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{review.reviewer?.name ?? 'Anonymous'}</p>
                <p className="text-[11px] text-slate-500">
                  {new Date(review.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  size={13}
                  className={index < review.rating ? 'fill-amber-400 text-amber-400' : 'fill-slate-100 text-slate-200'}
                />
              ))}
            </div>
          </div>

          {review.body && <p className="text-sm leading-relaxed text-slate-700">{review.body}</p>}

          {review.vendorReply && (
            <div className="mt-3 rounded-xl border border-aqua-100 bg-aqua-50 p-3">
              <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-aqua-700">Vendor reply</p>
              <p className="text-sm text-slate-700">{review.vendorReply}</p>
            </div>
          )}
        </article>
      ))}

      {hasMore && (
        <button
          onClick={() => setPage((current) => current + 1)}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
        >
          <ChevronDown size={15} />
          Load more reviews
        </button>
      )}
    </div>
  );
}
