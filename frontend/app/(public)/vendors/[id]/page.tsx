import Image from 'next/image';
import Link from 'next/link';
import {
  Star,
  MapPin,
  CheckCircle,
  MessageCircle,
  Package,
  ChevronLeft,
  Scale,
  Ruler,
  Palette,
  BadgeCheck,
} from 'lucide-react';
import { notFound } from 'next/navigation';
import { CallButton } from '@/components/call/CallButton';
import { ListingCard } from '@/components/listings/ListingCard';
import { ReviewList } from '@/components/vendor/ReviewList';
import { API_BASE_URL } from '@/lib/api';

async function getVendor(id: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/vendors/${id}`, { next: { revalidate: 60 } });
    if (!response.ok) return null;
    return response.json();
  } catch {
    return null;
  }
}

export default async function VendorProfilePage({ params }: { params: { id: string } }) {
  const vendor = await getVendor(params.id);
  if (!vendor) notFound();

  const whatsappUrl = vendor.whatsapp ? `https://wa.me/${vendor.whatsapp.replace(/\D/g, '')}` : null;

  const qualityBadges = [
    { label: 'Weight', Icon: Scale },
    { label: 'Size', Icon: Ruler },
    { label: 'Color', Icon: Palette },
    { label: 'Quality', Icon: BadgeCheck },
  ];

  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-5">
        <section className="aqua-card relative mb-5 overflow-hidden p-4 sm:p-5">
          <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/45" />
          <div className="absolute -left-10 -bottom-12 h-28 w-28 rounded-full bg-aqua-200/70" />

          <div className="relative">
            <Link
              href="/"
              className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white"
            >
              <ChevronLeft size={18} className="text-ink" />
            </Link>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-aqua-100 shadow-sm">
                {vendor.profilePicUrl ? (
                  <Image src={vendor.profilePicUrl} alt={vendor.shopName} fill className="object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm font-semibold text-slate-500">Shop</div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-extrabold text-ink sm:text-2xl">{vendor.shopName}</h1>
                  {vendor.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-aqua-100 px-2 py-0.5 text-[11px] font-bold text-aqua-700">
                      <CheckCircle size={10} />
                      Verified
                    </span>
                  )}
                </div>

                {vendor.location && (
                  <p className="mb-2 inline-flex items-center gap-1 text-sm text-slate-600">
                    <MapPin size={13} className="text-slate-500" />
                    <span>{vendor.location.city ?? vendor.location.addressText}</span>
                    {vendor.distance !== undefined && (
                      <span className="font-semibold text-aqua-700">| {(vendor.distance / 1000).toFixed(1)} km</span>
                    )}
                  </p>
                )}

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        size={12}
                        className={
                          index < Math.round(vendor.avgRating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-slate-100 text-slate-200'
                        }
                      />
                    ))}
                  </div>
                  <span className="text-sm font-bold text-ink">{Number(vendor.avgRating).toFixed(1)}</span>
                  <span className="text-xs text-slate-500">({vendor.totalReviews} reviews)</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="aqua-card mb-5 p-4 sm:p-5">
          {vendor.description && <p className="text-sm leading-relaxed text-slate-700">{vendor.description}</p>}

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {qualityBadges.map(({ label, Icon }) => (
              <div key={label} className="qual-badge bg-aqua-50 text-aqua-700">
                <Icon size={18} />
                <span className="text-[11px] font-bold">{label}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <CallButton vendorId={vendor.id} vendorName={vendor.shopName} />
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-100"
              >
                <MessageCircle size={15} />
                WhatsApp
              </a>
            )}
          </div>
        </section>

        <section className="aqua-card mb-5 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="inline-flex items-center gap-2">
              <Package size={16} className="text-aqua-700" />
              <h2 className="text-base font-extrabold text-ink sm:text-lg">New arrivals</h2>
            </div>
            <span className="rounded-full bg-aqua-100 px-2 py-1 text-xs font-bold text-aqua-700">
              {vendor.listings?.length ?? 0}
            </span>
          </div>

          {vendor.listings?.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {vendor.listings.map((listing: any) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-aqua-200 bg-white p-8 text-center text-sm font-semibold text-slate-500">
              No active listings yet.
            </div>
          )}
        </section>

        <section className="aqua-card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Star size={16} className="fill-amber-400 text-amber-400" />
            <h2 className="text-base font-extrabold text-ink sm:text-lg">Reviews</h2>
            {vendor.totalReviews > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">
                {vendor.totalReviews}
              </span>
            )}
          </div>
          <ReviewList vendorId={vendor.id} />
        </section>
      </div>
    </div>
  );
}
