'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Upload, X, Loader2, Camera, AlertCircle, Clock, ChevronLeft } from 'lucide-react';
import { FISH_CATEGORIES, PRICE_UNITS, MAX_LISTING_PHOTOS } from '@/lib/constants';

export default function NewListingPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fishName, setFishName] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [price, setPrice] = useState('');
  const [priceUnit, setPriceUnit] = useState('per_fish');
  const [description, setDescription] = useState('');
  const [availability, setAvailability] = useState(1);
  const [photos, setPhotos] = useState<{ file: File; preview: string; url?: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadPhoto(file: File): Promise<string> {
    const form = new FormData();
    form.append('file', file);
    const response = await fetch('/api/upload/photo', { method: 'POST', body: form });
    if (!response.ok) throw new Error('Upload failed');
    const { url } = await response.json();
    return url;
  }

  async function handlePhotoSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (photos.length + files.length > MAX_LISTING_PHOTOS) {
      setError(`Maximum ${MAX_LISTING_PHOTOS} photos allowed`);
      return;
    }

    setUploading(true);
    setError(null);
    const newPhotos = await Promise.all(
      files.map(async (file) => {
        const preview = URL.createObjectURL(file);
        const url = await uploadPhoto(file);
        return { file, preview, url };
      })
    );

    setPhotos((previous) => [...previous, ...newPhotos]);
    setUploading(false);
  }

  function removePhoto(index: number) {
    setPhotos((previous) => {
      URL.revokeObjectURL(previous[index].preview);
      return previous.filter((_, itemIndex) => itemIndex !== index);
    });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (photos.length === 0) {
      setError('Please add at least one photo of the fish');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fishName: fishName.trim(),
          categoryId,
          price: Number(price),
          priceUnit,
          description: description.trim() || undefined,
          availability,
          photos: photos.map((photo) => photo.url!).filter(Boolean),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? 'Failed to create listing');
      }

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-5">
        <section className="aqua-card relative mb-5 overflow-hidden p-4 sm:p-5">
          <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-white/45" />
          <div className="absolute -left-8 -bottom-10 h-24 w-24 rounded-full bg-aqua-200/70" />

          <div className="relative flex items-start gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white"
            >
              <ChevronLeft size={18} className="text-ink" />
            </Link>
            <div>
              <h1 className="text-xl font-extrabold text-ink sm:text-2xl">Add new listing</h1>
              <p className="mt-1 text-sm text-slate-600">Create a clean listing with clear photos and pricing.</p>
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="aqua-card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-ink">
                <Camera size={15} className="text-aqua-600" />
                Fish photos
                <span className="text-red-500">*</span>
              </label>
              <span className="text-xs font-semibold text-slate-500">
                {photos.length}/{MAX_LISTING_PHOTOS}
              </span>
            </div>
            <p className="mb-3 text-xs text-slate-500">Add bright, clear photos. First photo becomes cover.</p>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {photos.map((photo, index) => (
                <div key={index} className="group relative aspect-square overflow-hidden rounded-2xl bg-aqua-100">
                  <Image src={photo.preview} alt="" fill className="object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-white"
                  >
                    <X size={12} />
                  </button>
                  {index === 0 && (
                    <span className="absolute bottom-1 left-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Cover
                    </span>
                  )}
                </div>
              ))}

              {photos.length < MAX_LISTING_PHOTOS && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-aqua-200 bg-white text-slate-500 hover:bg-aqua-50 disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 size={16} className="animate-spin text-aqua-600" />
                  ) : (
                    <>
                      <Upload size={16} />
                      <span className="text-[11px] font-semibold">Add</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handlePhotoSelect}
            />
          </section>

          <section className="aqua-card space-y-4 p-4 sm:p-5">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                Fish name
              </label>
              <input
                type="text"
                value={fishName}
                onChange={(event) => setFishName(event.target.value)}
                required
                placeholder="Guppy, Betta, Clownfish..."
                className="input"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-600">Category</label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {FISH_CATEGORIES.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setCategoryId(category.id)}
                    className={`rounded-xl border px-3 py-2 text-sm font-bold transition-colors ${
                      categoryId === category.id
                        ? 'border-aqua-600 bg-aqua-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">Price (Rs)</label>
                <input
                  type="number"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  required
                  min={1}
                  placeholder="150"
                  className="input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">Unit</label>
                <select value={priceUnit} onChange={(event) => setPriceUnit(event.target.value)} className="input">
                  {PRICE_UNITS.map((unit) => (
                    <option key={unit.value} value={unit.value}>
                      {unit.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                Quantity available
              </label>
              <input
                type="number"
                value={availability}
                onChange={(event) => setAvailability(Number(event.target.value))}
                min={1}
                className="input sm:w-48"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wide text-slate-600">Description</label>
                <span className={`text-xs font-semibold ${description.length > 250 ? 'text-amber-600' : 'text-slate-500'}`}>
                  {description.length}/280
                </span>
              </div>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value.slice(0, 280))}
                rows={4}
                placeholder="Size, color, care tips, and special traits."
                className="input resize-none"
              />
            </div>
          </section>

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <div className="inline-flex items-start gap-2">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                {error}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            <div className="inline-flex items-start gap-2">
              <Clock size={14} className="mt-0.5 shrink-0" />
              Listing auto-expires in 48 hours. You can relist anytime from dashboard.
            </div>
          </div>

          <button type="submit" disabled={submitting || uploading} className="btn-dark w-full justify-center text-sm py-3.5">
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Publishing...
              </>
            ) : (
              'Publish listing'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
