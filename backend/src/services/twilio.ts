import Twilio from 'twilio';

const client = Twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!);
const TWILIO_NUMBER  = process.env.TWILIO_PHONE_NUMBER!;
const TWILIO_APP_SID = process.env.TWILIO_APP_SID!;

export function generateVoiceToken(identity: string): string {
  const { AccessToken } = Twilio.jwt;
  const { VoiceGrant }  = AccessToken;

  const grant = new VoiceGrant({
    outgoingApplicationSid: TWILIO_APP_SID,
    incomingAllow: false,
  });

  const token = new AccessToken(
    process.env.TWILIO_ACCOUNT_SID!,
    process.env.TWILIO_API_KEY!,
    process.env.TWILIO_API_SECRET!,
    { identity, ttl: 3600 }
  );
  token.addGrant(grant);
  return token.toJwt();
}

export function buildCallTwiml(vendorPhone: string): string {
  const twiml = new Twilio.twiml.VoiceResponse();
  const dial  = twiml.dial({ callerId: TWILIO_NUMBER });
  dial.number(vendorPhone);
  return twiml.toString();
}

export async function sendOtp(phone: string): Promise<void> {
  await client.verify.v2
    .services(process.env.TWILIO_VERIFY_SERVICE_SID!)
    .verifications.create({ to: phone, channel: 'sms' });
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const result = await client.verify.v2
    .services(process.env.TWILIO_VERIFY_SERVICE_SID!)
    .verificationChecks.create({ to: phone, code });
  return result.status === 'approved';
}
