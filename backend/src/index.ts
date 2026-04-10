import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import crypto from 'node:crypto';

import { authRoutes }     from './routes/auth.js';
import { listingsRoutes } from './routes/listings.js';
import { callsRoutes }    from './routes/calls.js';
import { mapRoutes }      from './routes/map.js';
import { scheduleExpiryJobs } from './workers/expiryWorker.js';

const app = Fastify({ logger: true });

// ─── Validate JWT_SECRET ──────────────────────────────────────────────────────
if (!process.env.JWT_SECRET) {
  console.warn('[server] JWT_SECRET missing! Generating fallback (restart after setting in .env)');
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
}

// ─── Plugins ──────────────────────────────────────────────────────────────────
await app.register(cors, {
  origin: process.env.NODE_ENV === 'production'
    ? ['https://aquamarket.app', 'https://www.aquamarket.app']
    : true,
});

await app.register(jwt, { secret: process.env.JWT_SECRET });

await app.register(multipart, {
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

// ─── Auth decorators ──────────────────────────────────────────────────────────
app.decorate('authenticate', async (req: any, reply: any) => {
  try {
    await req.jwtVerify();
  } catch {
    reply.status(401).send({ error: 'Unauthorized' });
  }
});

app.decorate('requireVendor', async (req: any, reply: any) => {
  if (req.user?.role !== 'vendor') {
    reply.status(403).send({ error: 'Vendor account required' });
  }
});

// ─── Routes ───────────────────────────────────────────────────────────────────
await app.register(authRoutes,     { prefix: '/v1' });
await app.register(listingsRoutes, { prefix: '/v1' });
await app.register(callsRoutes,    { prefix: '/v1' });
await app.register(mapRoutes,      { prefix: '/v1' });

app.get('/health', async () => ({ status: 'ok', ts: new Date().toISOString() }));

// ─── Background workers ───────────────────────────────────────────────────────
try {
  await scheduleExpiryJobs();
} catch (error) {
  app.log.error({ err: error }, '[scheduler] Failed to start background workers');
}

// ─── Start ────────────────────────────────────────────────────────────────────
const port = Number(process.env.PORT ?? 4000);
await app.listen({ port, host: '0.0.0.0' });
console.log(`[server] AquaMarket API running on :${port}`);
console.log(`[server] JWT_SECRET ${process.env.JWT_SECRET ? '✓ set' : '✗ missing'}`);
