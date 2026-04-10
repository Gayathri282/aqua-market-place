# AquaMarket — Multi-Vendor Aquarium Fish Marketplace
## Full Technical & Product Plan

---

## 1. PRODUCT OVERVIEW

AquaMarket is a hyper-local, mobile-first marketplace connecting fish vendors with buyers in real time. It solves the core problem that fish availability is perishable and highly localized — buyers don't know which nearby shops have stock today.

**Core Value Propositions:**
- Buyers: Discover available fish near them right now, not stale listings
- Vendors: Zero-friction inventory broadcasting with automatic expiry
- Trust: Real photos, real ratings, direct in-app calling

**Business Model:**
- Free for buyers
- Vendor subscription tiers (Free: 5 listings/day, Pro: unlimited + featured placement)
- Commission on future payment integration (Phase 2)

---

## 2. FEATURE BREAKDOWN

### 2.1 Homepage
- Hero: "Find Fish Near You" CTA with location prompt
- Category selector: Aquarium Fish | Sea Fish | River Fish
- Featured Listings preview grid for each category (6 items each)
- Active vendor count badge (real-time)
- Radius picker for "Near You" section

### 2.2 Category Pages
- Dedicated pages: /aquarium, /sea, /river
- Search bar: fish name (debounced, 300ms)
- Location-based nearest shop search (reverse geocode + distance sort)
- Filter panel:
  - Price range (slider, min/max)
  - Distance radius (1km–20km slider)
  - Vendor rating (1–5 stars minimum)
  - Availability (In Stock only toggle)
- Listing cards: fish photo, name, price, vendor name, distance, rating, expiry countdown

### 2.3 Vendor System
- Onboarding flow (5 steps):
  1. Account creation (phone OTP)
  2. Shop profile (name, photo, description)
  3. Location setup (GPS pin or manual address)
  4. Contact details (phone, optional WhatsApp link)
  5. First listing upload
- Dashboard:
  - Active listings with expiry countdown timers
  - Re-list button (one-tap re-upload same listing)
  - Analytics: views, calls received, profile visits
- Listing creation form:
  - Up to 5 photos (required, no stock images — watermark detection planned)
  - Fish name (autocomplete from taxonomy DB)
  - Price (per fish / per pair / per lot)
  - Description (max 280 chars)
  - Availability count
  - Auto-expires: 48 hours from upload time

### 2.4 Map & Location System
- Full-screen map view (toggle from list view)
- Vendor pins clustered at zoom-out
- Clicking pin: vendor card popover (shop name, rating, fish count, distance)
- Tapping card: full vendor profile
- Radius slider overlaid on map (circle drawn around user)
- "Use My Location" button (browser Geolocation API)
- Fallback: manual city/area search

### 2.5 User Features
- Guest browsing (no login required to view)
- Login required for: calling, reviewing, saving favorites
- Saved vendors list
- Search history
- Push notifications: "New [Aquarium Fish] listed within 2km of you"

### 2.6 Review System
- Post-interaction review prompt (after a call or visit mark)
- Star rating 1–5
- Written review (max 500 chars)
- Vendor can respond to reviews
- Reviews moderated (spam filter, profanity filter)
- Displayed: average rating, total count, most recent 10

### 2.7 Communication System
- In-app VoIP calling via WebRTC (peer-to-peer when possible)
- Twilio Programmable Voice as fallback/PSTN bridge
- Number masking: user and vendor never see each other's real numbers
- Call log visible to both parties
- "WhatsApp" deep-link button as secondary option (if vendor opted in)

### 2.8 Listing Expiry System
- Listings auto-expire after 48 hours (hard delete from active index)
- Soft-delete: moved to vendor's archived listings (30-day retention)
- 6-hour warning notification to vendor before expiry
- 1-hour warning notification
- One-tap "Re-list" extends by another 48 hours (creates new listing record)

---

## 3. USER FLOW

### Buyer Flow
```
Open App
  ↓
Location Permission Prompt → "Find Fish Near You"
  ↓
Homepage
  ├── Select Category (Aquarium / Sea / River)
  │     ↓
  │   Category Page
  │     ├── Browse listings (list or map view)
  │     ├── Apply filters (price, distance, rating)
  │     ├── Tap listing card
  │     │     ↓
  │     │   Fish Detail Page
  │     │     ├── Photos, description, price
  │     │     ├── Vendor profile summary
  │     │     └── [Call Vendor] button → In-app VoIP call
  │     └── Tap map pin → Vendor profile
  │           ↓
  │         Vendor Profile Page
  │           ├── All active listings
  │           ├── Ratings & reviews
  │           └── [Call Vendor] / [WhatsApp]
  └── Featured Listings section (all 3 categories)
```

### Vendor Flow
```
Register (Phone OTP)
  ↓
Onboarding (5 steps)
  ↓
Vendor Dashboard
  ├── [+ Add Listing]
  │     ↓
  │   Upload Form
  │     ├── Photos (drag/tap, up to 5)
  │     ├── Fish name (autocomplete)
  │     ├── Price, description, count
  │     └── [Submit] → Listing live, 48hr timer starts
  ├── Active Listings (with countdown timers)
  │     ├── [Re-list] → Extends 48hrs
  │     └── [Edit] / [Delete]
  ├── Reviews received
  └── Analytics (views, calls, visits)
```

---

## 4. DATABASE SCHEMA

### users
```sql
users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone           VARCHAR(20) UNIQUE NOT NULL,
  name            VARCHAR(100),
  email           VARCHAR(255) UNIQUE,
  role            ENUM('buyer', 'vendor', 'admin') DEFAULT 'buyer',
  avatar_url      TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  last_active     TIMESTAMPTZ
)
```

### vendor_profiles
```sql
vendor_profiles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  shop_name       VARCHAR(150) NOT NULL,
  description     TEXT,
  profile_pic_url TEXT,
  phone           VARCHAR(20),
  whatsapp        VARCHAR(20),
  is_verified     BOOLEAN DEFAULT FALSE,
  avg_rating      DECIMAL(3,2) DEFAULT 0.00,
  total_reviews   INTEGER DEFAULT 0,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
)
```

### vendor_locations
```sql
vendor_locations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id       UUID REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  address_text    TEXT,
  city            VARCHAR(100),
  state           VARCHAR(100),
  country         VARCHAR(100) DEFAULT 'India',
  geom            GEOMETRY(POINT, 4326) NOT NULL,  -- PostGIS
  updated_at      TIMESTAMPTZ DEFAULT NOW()
)
-- Index:
CREATE INDEX idx_vendor_locations_geom ON vendor_locations USING GIST(geom);
```

### fish_categories
```sql
fish_categories (
  id              SERIAL PRIMARY KEY,
  slug            VARCHAR(50) UNIQUE NOT NULL,  -- 'aquarium', 'sea', 'river'
  label           VARCHAR(100) NOT NULL,
  icon_url        TEXT
)
```

### fish_taxonomy
```sql
fish_taxonomy (
  id              SERIAL PRIMARY KEY,
  common_name     VARCHAR(150) NOT NULL,
  scientific_name VARCHAR(200),
  category_id     INTEGER REFERENCES fish_categories(id),
  tags            TEXT[]
)
```

### listings
```sql
listings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id       UUID REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  category_id     INTEGER REFERENCES fish_categories(id),
  fish_name       VARCHAR(150) NOT NULL,
  taxonomy_id     INTEGER REFERENCES fish_taxonomy(id),
  description     VARCHAR(280),
  price           DECIMAL(10,2) NOT NULL,
  price_unit      ENUM('per_fish', 'per_pair', 'per_lot'),
  availability    INTEGER DEFAULT 1,
  photos          TEXT[] NOT NULL,          -- array of storage URLs
  status          ENUM('active', 'expired', 'deleted') DEFAULT 'active',
  view_count      INTEGER DEFAULT 0,
  expires_at      TIMESTAMPTZ NOT NULL,     -- created_at + 48 hours
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ               -- soft delete
)
-- Indexes:
CREATE INDEX idx_listings_vendor ON listings(vendor_id);
CREATE INDEX idx_listings_category ON listings(category_id);
CREATE INDEX idx_listings_status ON listings(status);
CREATE INDEX idx_listings_expires ON listings(expires_at) WHERE status = 'active';
```

### reviews
```sql
reviews (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id       UUID REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  reviewer_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  rating          SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body            VARCHAR(500),
  vendor_reply    VARCHAR(500),
  is_visible      BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
)
```

### calls
```sql
calls (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caller_id       UUID REFERENCES users(id),
  vendor_id       UUID REFERENCES vendor_profiles(id),
  listing_id      UUID REFERENCES listings(id),
  provider        ENUM('webrtc', 'twilio'),
  twilio_call_sid VARCHAR(100),
  duration_secs   INTEGER,
  status          ENUM('initiated', 'answered', 'missed', 'failed'),
  initiated_at    TIMESTAMPTZ DEFAULT NOW(),
  ended_at        TIMESTAMPTZ
)
```

### notifications
```sql
notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  type            VARCHAR(50),              -- 'listing_expiry', 'new_review', 'new_listing_nearby'
  payload         JSONB,
  is_read         BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
)
```

### saved_vendors
```sql
saved_vendors (
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  vendor_id       UUID REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  saved_at        TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, vendor_id)
)
```

---

## 5. API STRUCTURE

Base URL: `https://api.aquamarket.app/v1`

### Authentication
```
POST   /auth/send-otp          Body: { phone }
POST   /auth/verify-otp        Body: { phone, otp } → { token, user }
POST   /auth/refresh            Body: { refreshToken }
DELETE /auth/logout
```

### Users
```
GET    /users/me
PATCH  /users/me                Body: { name, email, avatar }
```

### Vendor Onboarding & Profile
```
POST   /vendors/onboard         Body: { shopName, description, phone, whatsapp }
GET    /vendors/:id             → vendor profile + active listings
PATCH  /vendors/me              Body: { shopName, description, ... }
POST   /vendors/me/location     Body: { lat, lng, addressText }
GET    /vendors/me/analytics    → { views, calls, profileVisits, last30days }
GET    /vendors/nearby          Query: ?lat=&lng=&radius=5000&category=aquarium
                                → [ { vendor, distance, activeListingCount } ]
```

### Listings
```
POST   /listings                Body: FormData { photos[], fishName, price, ... }
GET    /listings                Query: ?category=&lat=&lng=&radius=&minPrice=&maxPrice=&rating=&q=
GET    /listings/:id
PATCH  /listings/:id            Body: { price, description, availability }
DELETE /listings/:id
POST   /listings/:id/relist     → Creates new listing, expires old one
GET    /listings/featured       Query: ?category= → 6 per category
GET    /vendors/:id/listings    → All active listings for a vendor
```

### Map
```
GET    /map/vendors             Query: ?lat=&lng=&radius=&category=
                                → GeoJSON FeatureCollection of vendor pins
```

### Reviews
```
POST   /reviews                 Body: { vendorId, rating, body }
GET    /vendors/:id/reviews     Query: ?page=&limit=10
POST   /reviews/:id/reply       Body: { reply } (vendor only)
DELETE /reviews/:id             (admin only)
```

### Calls
```
POST   /calls/initiate          Body: { vendorId, listingId }
                                → { callId, twilioToken | webrtcOffer }
POST   /calls/:id/end           Body: { duration }
GET    /calls/history           (vendor: inbound, buyer: outbound)
```

### Notifications
```
GET    /notifications           Query: ?unreadOnly=true
PATCH  /notifications/read-all
```

### Search
```
GET    /search/fish             Query: ?q=guppy&category=aquarium → autocomplete results
GET    /search/vendors          Query: ?q=sharma+fish&lat=&lng=
```

---

## 6. RECOMMENDED TECH STACK

### Frontend (Web + Mobile)
| Layer | Choice | Reason |
|-------|--------|--------|
| Framework | **Next.js 14** (App Router) | SSR for SEO on listing pages, RSC for performance |
| Mobile | **React Native + Expo** | Code sharing with web, OTA updates |
| State | **Zustand** | Lightweight, no boilerplate |
| Data Fetching | **TanStack Query v5** | Caching, background refetch, optimistic updates |
| Maps | **Mapbox GL JS** | Better styling control than Google Maps, cheaper |
| Styling | **Tailwind CSS + shadcn/ui** | Fast, consistent design system |
| Real-time | **Socket.IO client** | Vendor pin updates, notification push |
| VoIP | **Twilio Voice JS SDK** | Browser calling with number masking |

### Backend
| Layer | Choice | Reason |
|-------|--------|--------|
| Runtime | **Node.js + Fastify** | High throughput, schema validation built-in |
| Language | **TypeScript** | Type safety across stack |
| ORM | **Drizzle ORM** | Type-safe SQL, great with PostgreSQL |
| Auth | **Phone OTP via Twilio Verify** | No password friction |
| File Storage | **Cloudinary** | Auto-resize/optimize fish photos, CDN delivery |
| Queue | **BullMQ + Redis** | Cron-like listing expiry, notification delivery |
| Real-time | **Socket.IO** (Redis adapter) | Scales across multiple server instances |

### Database
| Layer | Choice | Reason |
|-------|--------|--------|
| Primary DB | **PostgreSQL + PostGIS** | Geospatial queries (ST_DWithin for radius search) |
| Cache | **Redis** | Session tokens, rate limiting, nearby vendor cache |
| Search | **PostgreSQL FTS** (Phase 1) → **Meilisearch** (Phase 2) | Fish name autocomplete |

### Infrastructure
| Component | Choice |
|-----------|--------|
| Hosting | **Railway** (backend) + **Vercel** (Next.js) |
| DB | **Supabase** (managed PostgreSQL + PostGIS) |
| CDN | Cloudinary (images) + Vercel Edge (static) |
| VoIP | **Twilio Programmable Voice** |
| Push Notifications | **Firebase Cloud Messaging (FCM)** |
| Monitoring | **Sentry** (errors) + **PostHog** (analytics) |

---

## 7. SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────┐
│                        CLIENTS                          │
│  Next.js Web App          React Native (Expo) App       │
│  (Vercel Edge Network)    (iOS + Android)               │
└──────────────┬──────────────────────┬───────────────────┘
               │ HTTPS/WSS            │ HTTPS/WSS
               ▼                      ▼
┌─────────────────────────────────────────────────────────┐
│                    API GATEWAY (Nginx)                   │
│             Rate limiting / SSL termination             │
└──────────────┬──────────────────────────────────────────┘
               │
       ┌───────▼────────┐
       │  Fastify API   │◄──── JWT Auth Middleware
       │  (Node.js TS)  │
       └───┬────┬───┬───┘
           │    │   │
    ┌──────▼┐ ┌─▼──────┐ ┌▼──────────┐
    │Postgres│ │ Redis  │ │ Socket.IO │
    │PostGIS │ │Cache   │ │ Server    │
    └──────┬─┘ └────────┘ └───────────┘
           │
    ┌──────▼──────┐
    │  BullMQ     │  ← Background Workers
    │  Workers    │
    │  ┌────────┐ │
    │  │Expiry  │ │  → Marks listings expired, notifies vendor
    │  │Worker  │ │
    │  ├────────┤ │
    │  │Notify  │ │  → FCM push to mobile, in-app notification
    │  │Worker  │ │
    │  └────────┘ │
    └─────────────┘

External Services:
  Twilio Verify    → OTP authentication
  Twilio Voice     → Masked in-app calling
  Cloudinary       → Photo upload/CDN
  Mapbox           → Map tiles + geocoding
  FCM              → Push notifications
```

### Geospatial Query (Core)
```sql
-- Find vendors within 5km of buyer's location
SELECT
  vp.id, vp.shop_name, vp.avg_rating,
  ST_Distance(vl.geom, ST_MakePoint($lng, $lat)::geography) AS distance_meters,
  COUNT(l.id) FILTER (WHERE l.status = 'active') AS active_listings
FROM vendor_profiles vp
JOIN vendor_locations vl ON vp.id = vl.vendor_id
LEFT JOIN listings l ON vp.id = l.vendor_id
WHERE ST_DWithin(
  vl.geom,
  ST_MakePoint($lng, $lat)::geography,
  $radius_meters  -- e.g., 5000 for 5km
)
AND vp.is_active = TRUE
GROUP BY vp.id, vp.shop_name, vp.avg_rating, vl.geom
ORDER BY distance_meters ASC;
```

### 48-Hour Expiry Worker
```typescript
// BullMQ repeatable job — runs every 5 minutes
async function processExpiredListings() {
  const expired = await db
    .update(listings)
    .set({ status: 'expired' })
    .where(
      and(
        eq(listings.status, 'active'),
        lte(listings.expires_at, new Date())
      )
    )
    .returning({ id: listings.id, vendorId: listings.vendor_id });

  // Queue notifications for vendors
  for (const listing of expired) {
    await notifyWorker.add('listing-expired', {
      vendorId: listing.vendorId,
      listingId: listing.id,
    });
  }
}

// Warning job — runs every hour
async function sendExpiryWarnings() {
  const soonExpiring = await db
    .select()
    .from(listings)
    .where(
      and(
        eq(listings.status, 'active'),
        between(
          listings.expires_at,
          new Date(),
          new Date(Date.now() + 6 * 60 * 60 * 1000)
        )
      )
    );
  // Push "Your listing expires in 6 hours" notification
}
```

### In-App Calling Flow (Twilio)
```
Buyer taps [Call Vendor]
        ↓
POST /calls/initiate → Server
        ↓
Server creates Twilio Voice call:
  - From: Twilio number (masks buyer)
  - To: Vendor's real number
  - Connects via Twilio Conference Room
        ↓
Returns TwiML token to buyer app
        ↓
Buyer app connects to Twilio SDK
        ↓
Both parties connected — numbers never exposed
```

---

## 8. KEY CHALLENGES + SOLUTIONS

### Challenge 1: Listing Freshness vs. Vendor Friction
**Problem:** 48-hour expiry is aggressive. Vendors may churn if re-listing is annoying.
**Solution:**
- One-tap "Re-list" button (pre-fills all fields)
- Morning push reminder: "3 of your listings expire today — Re-list in one tap"
- Batch re-list: select multiple, re-list all at once

### Challenge 2: Location Accuracy in Dense Urban Areas
**Problem:** GPS can be off by 50–200m in cities.
**Solution:**
- Allow vendor to manually drag map pin to exact shop location
- Show "approximately X meters" on distance display
- Never show exact address — show only distance + area name

### Challenge 3: Fake/Stock Photo Listings
**Problem:** Vendors may use downloaded stock images instead of real fish photos.
**Solution:**
- Enforce metadata check (EXIF timestamp must be within 7 days)
- AI moderation via Cloudinary's content moderation add-on (flags stock images)
- User reporting button on every listing
- Manual review queue for flagged listings

### Challenge 4: Cold Start (No Vendors, No Buyers)
**Problem:** Marketplace chicken-and-egg problem.
**Solution:**
- Launch in one city first (supply side: onboard 20 vendors manually)
- Offer 3-month free Pro tier to first 50 vendors
- Partner with local fish wholesale markets
- WhatsApp groups exist in this niche — advertise there

### Challenge 5: VoIP Call Quality in Low Bandwidth
**Problem:** Fish shops may be in areas with poor internet.
**Solution:**
- Primary: Twilio PSTN bridge (connects via actual phone network, not VoIP)
- WebRTC only when both parties on good connection
- Automatic fallback detection based on RTT ping before call initiation
- WhatsApp deeplink as tertiary fallback

### Challenge 6: Geospatial Query Performance at Scale
**Problem:** Every page load triggers radius search on growing dataset.
**Solution:**
- PostGIS GIST index (already in schema)
- Redis cache: cache nearby vendor list per grid cell (H3 hexagonal grid)
- Cache TTL: 5 minutes (vendors don't move)
- Cache invalidation on new listing or vendor location update

---

## 9. SCALABILITY CONSIDERATIONS

### Phase 1 (0–1,000 vendors, single city)
- Single Fastify instance on Railway
- Supabase free tier (PostgreSQL)
- Cloudinary free tier
- Socket.IO without Redis adapter (single instance fine)

### Phase 2 (1,000–10,000 vendors, multi-city)
- Horizontally scale API (Railway autoscale or move to Fly.io)
- Socket.IO with Redis adapter (pub/sub across instances)
- Meilisearch for fish name autocomplete (replace PostgreSQL FTS)
- Read replicas for geospatial queries
- H3 hexagonal grid caching for vendor discovery

### Phase 3 (10,000+ vendors, national)
- Move to Kubernetes (EKS or GKE)
- Split services: listings-service, calling-service, notification-service
- CDN for Mapbox tiles (cache at edge)
- Database sharding by city/region
- Introduce message queue (RabbitMQ) for inter-service comms
- Real-time with dedicated Socket.IO cluster

### Database Indexing Strategy
```sql
-- Full-text search on fish names
CREATE INDEX idx_listings_fish_fts ON listings
  USING GIN(to_tsvector('english', fish_name));

-- Covering index for category + status queries
CREATE INDEX idx_listings_category_status
  ON listings(category_id, status, expires_at)
  WHERE status = 'active';

-- Fast expiry job
CREATE INDEX idx_listings_expiry_active
  ON listings(expires_at)
  WHERE status = 'active';
```

---

## 10. PROJECT FOLDER STRUCTURE

```
aqua-marketplace/
├── apps/
│   ├── web/                    # Next.js 14 web app
│   │   ├── app/
│   │   │   ├── (public)/
│   │   │   │   ├── page.tsx              # Homepage
│   │   │   │   ├── aquarium/page.tsx     # Category page
│   │   │   │   ├── sea/page.tsx
│   │   │   │   ├── river/page.tsx
│   │   │   │   ├── vendors/[id]/page.tsx # Vendor profile
│   │   │   │   └── listings/[id]/page.tsx
│   │   │   ├── (vendor)/
│   │   │   │   ├── dashboard/page.tsx
│   │   │   │   ├── listings/new/page.tsx
│   │   │   │   └── onboarding/page.tsx
│   │   │   └── (auth)/
│   │   │       └── login/page.tsx
│   │   └── components/
│   │       ├── map/MapView.tsx
│   │       ├── listings/ListingCard.tsx
│   │       ├── vendor/VendorPin.tsx
│   │       └── call/CallButton.tsx
│   └── mobile/                 # React Native (Expo)
│       ├── app/
│       └── components/
├── packages/
│   ├── api/                    # Fastify backend
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   │   ├── auth.ts
│   │   │   │   ├── listings.ts
│   │   │   │   ├── vendors.ts
│   │   │   │   ├── reviews.ts
│   │   │   │   ├── calls.ts
│   │   │   │   └── map.ts
│   │   │   ├── workers/
│   │   │   │   ├── expiryWorker.ts
│   │   │   │   └── notifyWorker.ts
│   │   │   ├── db/
│   │   │   │   ├── schema.ts        # Drizzle schema
│   │   │   │   └── migrations/
│   │   │   └── services/
│   │   │       ├── twilio.ts
│   │   │       ├── cloudinary.ts
│   │   │       └── geo.ts
│   └── shared/                 # Shared types, utils
│       ├── types/
│       └── constants/
├── docs/
│   └── PLAN.md                 # This file
├── turbo.json                  # Turborepo config
└── package.json
```

---

*Plan version: 1.0 | Date: 2026-04-06 | Project: AquaMarket*
