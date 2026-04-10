# AquaMarket Backend

## Quick Start

1. Install dependencies: `npm install`
2. Copy env: `cp .env.example .env`
3. **Edit `.env`**:
   - `JWT_SECRET=your-super-secret-jwt-key-here` (32+ characters, keep private!)
   - Twilio: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
   - Database: `DATABASE_URL`
   - Redis: `REDIS_URL`
   - Cloudinary: `CLOUDINARY_*`
4. Run: `npm run dev`

## Scripts
- `npm run dev` - Development with hot reload
- `npm run build` - Production build
- `npm start` - Production server

## Environment Variables
See `.env.example` for all required vars.

JWT_SECRET is now validated with fallback generation, but **set it properly for production**.

