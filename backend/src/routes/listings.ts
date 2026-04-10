import type { FastifyPluginAsync } from 'fastify';
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { listings, vendorProfiles, fishCategories } from '../db/schema.js';
import { LISTING_EXPIRY_MS, FEATURED_LISTINGS_PER_CATEGORY } from '../constants.js';
import type { CreateListingBody, ListingQuery } from '../types/index.js';

export const listingsRoutes: FastifyPluginAsync = async (fastify) => {

  // GET /listings — search + filter
  fastify.get<{ Querystring: ListingQuery }>('/listings', async (req, reply) => {
    const { category, lat, lng, radius = 5000, minPrice, maxPrice, minRating, q, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    if (lat !== undefined && lng !== undefined) {
      const rows = await db.execute(sql`
        SELECT
          l.*,
          vp.shop_name, vp.avg_rating, vp.profile_pic_url,
          fc.slug AS category_slug,
          ST_Distance(vl.geom, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography) AS distance_meters,
          (EXTRACT(EPOCH FROM (l.expires_at - NOW())) * 1000)::bigint AS time_remaining_ms
        FROM listings l
        JOIN vendor_profiles vp ON l.vendor_id = vp.id
        JOIN vendor_locations vl ON vp.id = vl.vendor_id
        JOIN fish_categories fc ON l.category_id = fc.id
        WHERE l.status = 'active'
          AND ST_DWithin(vl.geom, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${radius})
          ${category  ? sql`AND fc.slug = ${category}` : sql``}
          ${q         ? sql`AND to_tsvector('english', l.fish_name) @@ plainto_tsquery('english', ${q})` : sql``}
          ${minPrice !== undefined ? sql`AND l.price >= ${minPrice}` : sql``}
          ${maxPrice !== undefined ? sql`AND l.price <= ${maxPrice}` : sql``}
          ${minRating !== undefined ? sql`AND vp.avg_rating >= ${minRating}` : sql``}
        ORDER BY distance_meters ASC
        LIMIT ${limit} OFFSET ${offset}
      `);
      return reply.send({ data: rows.rows, page, limit });
    }

    const conditions = [eq(listings.status, 'active')];
    if (category)   conditions.push(sql`${listings.categoryId} = (SELECT id FROM fish_categories WHERE slug = ${category})`);
    if (q)          conditions.push(sql`to_tsvector('english', ${listings.fishName}) @@ plainto_tsquery('english', ${q})`);
    if (minPrice !== undefined) conditions.push(gte(listings.price, String(minPrice)));
    if (maxPrice !== undefined) conditions.push(lte(listings.price, String(maxPrice)));
    if (minRating !== undefined) conditions.push(sql`${listings.vendorId} IN (SELECT id FROM vendor_profiles WHERE avg_rating >= ${minRating})`);

    const rows = await db
      .select({
        listing: listings,
        vendor: { id: vendorProfiles.id, shopName: vendorProfiles.shopName, avgRating: vendorProfiles.avgRating, profilePicUrl: vendorProfiles.profilePicUrl },
        categorySlug: fishCategories.slug,
      })
      .from(listings)
      .innerJoin(vendorProfiles, eq(listings.vendorId, vendorProfiles.id))
      .innerJoin(fishCategories, eq(listings.categoryId, fishCategories.id))
      .where(and(...conditions))
      .orderBy(desc(listings.createdAt))
      .limit(limit).offset(offset);

    return reply.send({ data: rows, page, limit });
  });

  // GET /listings/featured
  fastify.get('/listings/featured', async (_req, reply) => {
    const result: Record<string, any[]> = {};
    for (const slug of ['aquarium', 'sea', 'river']) {
      const rows = await db.execute(sql`
        SELECT l.id, l.fish_name, l.price, l.price_unit, l.photos, l.expires_at,
               vp.id AS vendor_id, vp.shop_name, vp.avg_rating, fc.slug AS category_slug,
               (EXTRACT(EPOCH FROM (l.expires_at - NOW())) * 1000)::bigint AS time_remaining_ms
        FROM listings l
        JOIN vendor_profiles vp ON l.vendor_id = vp.id
        JOIN fish_categories fc ON l.category_id = fc.id
        WHERE l.status = 'active' AND fc.slug = ${slug}
        ORDER BY vp.avg_rating DESC, l.view_count DESC
        LIMIT ${FEATURED_LISTINGS_PER_CATEGORY}
      `);
      result[slug] = rows.rows;
    }
    return reply.send(result);
  });

  // GET /listings/:id
  fastify.get<{ Params: { id: string } }>('/listings/:id', async (req, reply) => {
    const { id } = req.params;
    const [row] = await db.select().from(listings)
      .where(and(eq(listings.id, id), eq(listings.status, 'active'))).limit(1);
    if (!row) return reply.status(404).send({ error: 'Listing not found' });
    // Increment view count (fire and forget)
    db.execute(sql`UPDATE listings SET view_count = view_count + 1 WHERE id = ${id}`).catch(() => {});
    return reply.send(row);
  });

  // POST /listings
  fastify.post<{ Body: CreateListingBody }>(
    '/listings',
    { preHandler: [(fastify as any).authenticate, (fastify as any).requireVendor] },
    async (req, reply) => {
      const vendor = (req as any).vendor!;
      const { fishName, categoryId, price, priceUnit, description, availability, taxonomyId, photos } = req.body;
      if (!photos || photos.length === 0) return reply.status(400).send({ error: 'At least one photo is required' });
      const expiresAt = new Date(Date.now() + LISTING_EXPIRY_MS);
      const [listing] = await db.insert(listings).values({
        vendorId: vendor.id, categoryId, fishName, taxonomyId, description,
        price: String(price), priceUnit, availability, photos, expiresAt,
      }).returning();
      return reply.status(201).send(listing);
    }
  );

  // POST /listings/:id/relist
  fastify.post<{ Params: { id: string } }>(
    '/listings/:id/relist',
    { preHandler: [(fastify as any).authenticate, (fastify as any).requireVendor] },
    async (req, reply) => {
      const { id } = req.params;
      const vendor = (req as any).vendor!;
      const [existing] = await db.select().from(listings)
        .where(and(eq(listings.id, id), eq(listings.vendorId, vendor.id))).limit(1);
      if (!existing) return reply.status(404).send({ error: 'Listing not found' });

      const expiresAt = new Date(Date.now() + LISTING_EXPIRY_MS);
      const [newListing] = await db.insert(listings).values({
        vendorId: existing.vendorId, categoryId: existing.categoryId, fishName: existing.fishName,
        taxonomyId: existing.taxonomyId, description: existing.description, price: existing.price,
        priceUnit: existing.priceUnit, availability: existing.availability, photos: existing.photos, expiresAt,
      }).returning();

      await db.update(listings).set({ status: 'expired', deletedAt: new Date() }).where(eq(listings.id, id));
      return reply.status(201).send(newListing);
    }
  );

  // DELETE /listings/:id
  fastify.delete<{ Params: { id: string } }>(
    '/listings/:id',
    { preHandler: [(fastify as any).authenticate, (fastify as any).requireVendor] },
    async (req, reply) => {
      const { id } = req.params;
      const vendor = (req as any).vendor!;
      await db.update(listings).set({ status: 'deleted', deletedAt: new Date() })
        .where(and(eq(listings.id, id), eq(listings.vendorId, vendor.id)));
      return reply.status(204).send();
    }
  );
};
