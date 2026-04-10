'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Clock, Eye, Phone, RefreshCw, Trash2, TrendingUp, ChevronLeft, Sparkles } from 'lucide-react';

function ExpiryCountdown({ expiresAt }: { expiresAt: string }) {
  const msLeft = new Date(expiresAt).getTime() - Date.now();
  const hoursLeft = Math.floor(msLeft / (1000 * 60 * 60));
  const minsLeft = Math.floor((msLeft % (1000 * 60 * 60)) / (1000 * 60));
  const urgent = hoursLeft < 6;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
        urgent ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'
      }`}
    >
      <Clock size={10} />
      {hoursLeft > 0 ? `${hoursLeft}h ${minsLeft}m` : `${minsLeft}m`} left
    </span>
  );
}

export default function VendorDashboard() {
  const { data: listingsData, refetch } = useQuery({
    queryKey: ['vendor-listings'],
    queryFn: () => fetch('/api/vendors/me/listings').then((response) => response.json()),
  });

  const { data: analytics } = useQuery({
    queryKey: ['vendor-analytics'],
    queryFn: () => fetch('/api/vendors/me/analytics').then((response) => response.json()),
  });

  async function relist(listingId: string) {
    await fetch(`/api/listings/${listingId}/relist`, { method: 'POST' });
    refetch();
  }

  async function deleteListing(listingId: string) {
    if (!confirm('Remove this listing?')) return;
    await fetch(`/api/listings/${listingId}`, { method: 'DELETE' });
    refetch();
  }

  const listings = listingsData?.data ?? [];

  const stats = [
    { label: 'Views', value: analytics?.views ?? 0, icon: Eye, color: 'text-aqua-600', bg: 'bg-aqua-100' },
    { label: 'Calls', value: analytics?.calls ?? 0, icon: Phone, color: 'text-emerald-600', bg: 'bg-emerald-100' },
    { label: 'Listings', value: listings.length, icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-100' },
  ];

  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-5">
        <section className="aqua-card relative mb-5 overflow-hidden p-4 sm:p-5">
          <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-white/45" />
          <div className="absolute -left-8 -bottom-10 h-24 w-24 rounded-full bg-aqua-200/70" />

          <div className="relative flex items-start justify-between gap-3">
            <div>
              <div className="mb-2 flex items-center gap-3">
                <Link
                  href="/"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white"
                >
                  <ChevronLeft size={18} className="text-ink" />
                </Link>
                <h1 className="text-xl font-extrabold text-ink sm:text-2xl">Vendor Dashboard</h1>
              </div>
              <p className="text-sm text-slate-600">Track listings, calls, and performance in one place.</p>
            </div>

            <Link href="/listings/new" className="btn-dark shrink-0 px-4 py-2.5 text-sm">
              <Plus size={15} />
              Add
            </Link>
          </div>
        </section>

        <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className="aqua-card p-4 text-center">
              <div className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl ${bg}`}>
                <Icon size={17} className={color} />
              </div>
              <p className="text-2xl font-extrabold text-ink">{value}</p>
              <p className="text-xs font-semibold text-slate-500">{label}</p>
            </div>
          ))}
        </section>

        <section className="aqua-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink sm:text-lg">Active listings</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-aqua-100 px-2 py-1 text-xs font-bold text-aqua-700">
              <Sparkles size={12} />
              {listings.length}
            </span>
          </div>

          {listings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-aqua-200 bg-white p-10 text-center">
              <h3 className="text-base font-bold text-ink">No active listings</h3>
              <p className="mt-1 text-sm text-slate-500">Create your first listing to start selling.</p>
              <Link href="/listings/new" className="btn-dark mt-4 text-sm">
                <Plus size={14} />
                Add listing
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {listings.map((listing: any) => (
                <article
                  key={listing.id}
                  className="rounded-2xl border border-aqua-100 bg-white p-3 sm:p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-aqua-100">
                      {listing.photos?.[0] ? (
                        <Image src={listing.photos[0]} alt={listing.fishName} fill className="object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs font-semibold text-slate-500">
                          No photo
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{listing.fishName}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Rs {Number(listing.price).toLocaleString('en-IN')}
                        <span className="mx-1 text-slate-300">|</span>
                        {listing.availability} available
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <ExpiryCountdown expiresAt={listing.expiresAt} />
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          <Eye size={10} />
                          {listing.viewCount ?? 0}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:flex-col sm:items-stretch">
                      <button
                        onClick={() => relist(listing.id)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-aqua-100 px-3 py-2 text-xs font-bold text-aqua-700 hover:bg-aqua-200"
                      >
                        <RefreshCw size={11} />
                        Re-list
                      </button>
                      <button
                        onClick={() => deleteListing(listing.id)}
                        className="inline-flex flex-1 items-center justify-center rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
