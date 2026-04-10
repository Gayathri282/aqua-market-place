import { Worker, Queue } from 'bullmq';
import { eq, and, lte, between } from 'drizzle-orm';
import net from 'node:net';
import { db } from '../db/client.js';
import { listings } from '../db/schema.js';
import { LISTING_WARNING_HOURS } from '../constants.js';

type RedisConnection = {
  host: string;
  port: number;
  username?: string;
  password?: string;
  db?: number;
  tls?: Record<string, never>;
};

let started = false;

function getRedisConnection(): RedisConnection {
  const redisUrl = process.env.REDIS_URL;
  if (redisUrl) {
    const parsed = new URL(redisUrl);
    const rawDb = parsed.pathname.replace('/', '');
    const dbIndex = rawDb ? Number(rawDb) : undefined;

    return {
      host: parsed.hostname,
      port: parsed.port ? Number(parsed.port) : 6379,
      username: parsed.username || undefined,
      password: parsed.password || undefined,
      db: Number.isFinite(dbIndex) ? dbIndex : undefined,
      tls: parsed.protocol === 'rediss:' ? {} : undefined,
    };
  }

  return {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number(process.env.REDIS_PORT ?? 6379),
  };
}

async function canReachRedis(connection: RedisConnection, timeoutMs = 1500): Promise<boolean> {
  return await new Promise((resolve) => {
    const socket = net.createConnection({ host: connection.host, port: connection.port });

    socket.setTimeout(timeoutMs);

    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });

    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });

    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

export async function scheduleExpiryJobs() {
  if (started) return;

  const connection = getRedisConnection();
  const reachable = await canReachRedis(connection);

  if (!reachable) {
    console.warn(
      `[scheduler] Redis unreachable at ${connection.host}:${connection.port}. Skipping background workers.`
    );
    return;
  }

  const notifyQueue = new Queue('notifications', { connection });

  const expiryWorker = new Worker(
    'expiry-check',
    async () => {
      const now = new Date();
      const expired = await db
        .update(listings)
        .set({ status: 'expired' })
        .where(and(eq(listings.status, 'active'), lte(listings.expiresAt, now)))
        .returning({ id: listings.id, vendorId: listings.vendorId });

      for (const listing of expired) {
        await notifyQueue.add('listing-expired', {
          vendorId: listing.vendorId,
          listingId: listing.id,
          type: 'listing_expiry',
        });
      }

      if (expired.length > 0) {
        console.log(`[expiryWorker] Expired ${expired.length} listings`);
      }
    },
    { connection }
  );

  const warningWorker = new Worker(
    'expiry-warning',
    async () => {
      const now = new Date();

      for (const hours of LISTING_WARNING_HOURS) {
        const windowStart = new Date(now.getTime() + (hours - 0.25) * 60 * 60 * 1000);
        const windowEnd = new Date(now.getTime() + hours * 60 * 60 * 1000);

        const soonExpiring = await db
          .select({ id: listings.id, vendorId: listings.vendorId, fishName: listings.fishName })
          .from(listings)
          .where(and(eq(listings.status, 'active'), between(listings.expiresAt, windowStart, windowEnd)));

        for (const listing of soonExpiring) {
          await notifyQueue.add('listing-expiry-warning', {
            vendorId: listing.vendorId,
            listingId: listing.id,
            fishName: listing.fishName,
            hoursLeft: hours,
            type: 'listing_expiry_warning',
          });
        }
      }
    },
    { connection }
  );

  const expiryQueue = new Queue('expiry-check', { connection });
  const warningQueue = new Queue('expiry-warning', { connection });

  try {
    await expiryQueue.upsertJobScheduler('check-every-5min', { every: 5 * 60 * 1000 });
    await warningQueue.upsertJobScheduler('warn-every-hour', { every: 60 * 60 * 1000 });
    started = true;
    console.log('[scheduler] Expiry jobs scheduled');
  } catch (error) {
    await Promise.allSettled([
      expiryWorker.close(),
      warningWorker.close(),
      notifyQueue.close(),
      expiryQueue.close(),
      warningQueue.close(),
    ]);
    throw error;
  }
}
