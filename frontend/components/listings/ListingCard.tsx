import Image from 'next/image';
import Link from 'next/link';
import { Clock, MapPin } from 'lucide-react';
import type { Listing } from '@/lib/types';

interface ListingCardProps {
  listing: Listing;
  showDistance?: boolean;
}

function formatTimeRemaining(ms: number): string {
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));

  if (hours > 6) return `${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function ListingCard({ listing, showDistance = false }: ListingCardProps) {
  const expiringSoon =
    listing.timeRemainingMs !== undefined && listing.timeRemainingMs < 3 * 60 * 60 * 1000;

  return (
    <Link href={`/listings/${listing.id}`} className="group block">
      <article className="aqua-card-hover h-full">
        <div className="relative aspect-[16/10] overflow-hidden bg-aqua-100">
          {listing.photos?.[0] ? (
            <Image
              src={listing.photos[0]}
              alt={listing.fishName}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm font-semibold text-slate-500">
              No photo
            </div>
          )}

          {listing.timeRemainingMs !== undefined && (
            <span
              className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${
                expiringSoon ? 'bg-orange-500 text-white' : 'bg-white/95 text-slate-700'
              }`}
            >
              <Clock size={12} />
              {formatTimeRemaining(listing.timeRemainingMs)}
            </span>
          )}
        </div>

        <div className="flex h-full flex-col space-y-2 p-3.5 sm:p-4">
          <h3 className="truncate text-[15px] font-extrabold text-ink sm:text-base">{listing.fishName}</h3>

          <p className="inline-flex w-fit items-center rounded-full bg-aqua-100 px-3 py-1 text-sm font-extrabold text-aqua-700">
            Rs {Number(listing.price).toLocaleString('en-IN')}
            <span className="ml-1 text-xs font-semibold text-aqua-600">
              / {listing.priceUnit.replace(/_/g, ' ')}
            </span>
          </p>

          <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-2">
            <span className="truncate text-xs font-medium text-slate-500">
              {listing.vendor?.shopName ?? 'Local vendor'}
            </span>

            {showDistance && (listing as any).distance_meters !== undefined && (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-500">
                <MapPin size={12} />
                {formatDistance((listing as any).distance_meters)}
              </span>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}
