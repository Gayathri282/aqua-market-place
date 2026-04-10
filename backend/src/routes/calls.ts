import type { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { calls, vendorProfiles } from '../db/schema.js';
import { generateVoiceToken, buildCallTwiml } from '../services/twilio.js';

export const callsRoutes: FastifyPluginAsync = async (fastify) => {

  // POST /calls/initiate
  fastify.post<{ Body: { vendorId: string; listingId?: string } }>(
    '/calls/initiate',
    { preHandler: [(fastify as any).authenticate] },
    async (req, reply) => {
      const { vendorId, listingId } = req.body;
      const userId = (req as any).user!.id;

      const [vendor] = await db.select().from(vendorProfiles)
        .where(eq(vendorProfiles.id, vendorId)).limit(1);
      if (!vendor) return reply.status(404).send({ error: 'Vendor not found' });

      const twilioToken = generateVoiceToken(`buyer-${userId}`);
      const [call] = await db.insert(calls).values({
        callerId: userId, vendorId,
        listingId: listingId ?? null,
        provider: 'twilio', status: 'initiated',
      }).returning();

      return reply.send({ callId: call.id, provider: 'twilio', twilioToken });
    }
  );

  // POST /calls/twiml — Twilio webhook: routes call to vendor's real number
  fastify.post<{ Body: { To: string; From: string; CallSid: string } }>(
    '/calls/twiml',
    async (req, reply) => {
      const { To: vendorId, CallSid } = req.body;

      const [vendor] = await db
        .select({ phone: vendorProfiles.phone })
        .from(vendorProfiles)
        .where(eq(vendorProfiles.id, vendorId))
        .limit(1);

      if (!vendor) {
        return reply
          .header('Content-Type', 'text/xml')
          .send('<Response><Say>Vendor not found.</Say></Response>');
      }

      await db.update(calls).set({ twilioCallSid: CallSid })
        .where(eq(calls.twilioCallSid, null as any));

      return reply
        .header('Content-Type', 'text/xml')
        .send(buildCallTwiml(vendor.phone));
    }
  );

  // POST /calls/:id/end
  fastify.post<{ Params: { id: string }; Body: { duration: number } }>(
    '/calls/:id/end',
    { preHandler: [(fastify as any).authenticate] },
    async (req, reply) => {
      const { id } = req.params;
      await db.update(calls).set({
        status: 'answered',
        durationSecs: req.body.duration,
        endedAt: new Date(),
      }).where(eq(calls.id, id));
      return reply.status(204).send();
    }
  );
};
