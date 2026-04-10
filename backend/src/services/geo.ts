import { sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import type { NearbyVendorQuery, VendorGeoCollection } from '../types/index.js';

export async function findNearbyVendors({
  lat, lng, radius, category, minRating,
}: NearbyVendorQuery): Promise<VendorGeoCollection> {
  const rows = await db.execute(sql`
    SELECT
      vp.id,
      vp.shop_name,
      vp.avg_rating,
      vp.profile_pic_url,
      vl.lat,
      vl.lng,
      ST_Distance(
        vl.geom,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      ) AS distance_meters,
      COUNT(l.id) FILTER (
        WHERE l.status = 'active'
        ${category ? sql`AND fc.slug = ${category}` : sql``}
      ) AS active_listings
    FROM vendor_profiles vp
    JOIN vendor_locations vl ON vp.id = vl.vendor_id
    LEFT JOIN listings l ON vp.id = l.vendor_id AND l.status = 'active'
    LEFT JOIN fish_categories fc ON l.category_id = fc.id
    WHERE ST_DWithin(
      vl.geom,
      ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
      ${radius}
    )
    AND vp.is_active = TRUE
    ${minRating ? sql`AND vp.avg_rating >= ${minRating}` : sql``}
    GROUP BY vp.id, vp.shop_name, vp.avg_rating, vp.profile_pic_url, vl.lat, vl.lng, vl.geom
    ORDER BY distance_meters ASC
    LIMIT 200
  `);

  return {
    type: 'FeatureCollection',
    features: (rows.rows as any[]).map((row) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [Number(row.lng), Number(row.lat)] },
      properties: {
        vendorId:      row.id,
        shopName:      row.shop_name,
        avgRating:     Number(row.avg_rating),
        activeListings:Number(row.active_listings),
        profilePicUrl: row.profile_pic_url,
        distance:      Math.round(Number(row.distance_meters)),
      },
    })),
  };
}

/**
 * Reverse geocode using Nominatim (OpenStreetMap) — free, no API key.
 * Rate limit: max 1 req/second. Add caching for production.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=12`;
  const res = await fetch(url, {
    headers: {
      // Nominatim requires a descriptive User-Agent
      'User-Agent': 'AquaMarket/1.0 (aquamarket.app)',
    },
  });
  if (!res.ok) return 'Unknown area';
  const data = await res.json();
  // Return suburb/neighbourhood → city → state in order of preference
  const addr = data.address ?? {};
  return (
    addr.suburb ??
    addr.neighbourhood ??
    addr.town ??
    addr.city ??
    addr.state ??
    'Unknown area'
  );
}
