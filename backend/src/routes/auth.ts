import type { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { users } from '../db/schema.js';
import { sendOtp, verifyOtp } from '../services/twilio.js';

export const authRoutes: FastifyPluginAsync = async (fastify) => {

  // POST /auth/send-otp
  fastify.post<{ Body: { phone: string } }>('/auth/send-otp', async (req, reply) => {
    const { phone } = req.body;
    if (!phone) return reply.status(400).send({ error: 'Phone is required' });
    await sendOtp(phone);
    return reply.send({ ok: true });
  });

  // POST /auth/verify-otp
  fastify.post<{ Body: { phone: string; otp: string } }>('/auth/verify-otp', async (req, reply) => {
    const { phone, otp } = req.body;
    const valid = await verifyOtp(phone, otp);
    if (!valid) return reply.status(401).send({ error: 'Invalid OTP' });

    // Upsert user
    let [user] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
    if (!user) {
      [user] = await db.insert(users).values({ phone }).returning();
    } else {
      await db.update(users).set({ lastActive: new Date() }).where(eq(users.id, user.id));
    }

    const token = fastify.jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      { expiresIn: '30d' }
    );

    return reply.send({ token, user });
  });
};
