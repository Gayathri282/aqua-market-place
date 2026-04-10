import type { FastifyPluginAsync } from 'fastify';
import { findNearbyVendors } from '../services/geo.js';
import type { FishCategory } from '../types/index.js';

export const mapRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { lat: string; lng: string; radius?: string; category?: string };
  }>('/map/vendors', async (req, reply) => {
    const { lat, lng, radius = '5000', category } = req.query;

    if (!lat || !lng) {
      return reply.status(400).send({ error: 'lat and lng are required' });
    }

    const geoJson = await findNearbyVendors({
      lat: Number(lat),
      lng: Number(lng),
      radius: Number(radius),
      category: category as FishCategory | undefined,
    });

    return reply.send(geoJson);
  });
};
