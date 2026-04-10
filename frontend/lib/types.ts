// ─── Enums ────────────────────────────────────────────────────────────────────

export type UserRole = 'buyer' | 'vendor' | 'admin';
export type FishCategory = 'aquarium' | 'sea' | 'river';
export type PriceUnit = 'per_fish' | 'per_pair' | 'per_lot';
export type ListingStatus = 'active' | 'expired' | 'deleted';
export type CallStatus = 'initiated' | 'answered' | 'missed' | 'failed';
export type CallProvider = 'webrtc' | 'twilio';

// ─── Core Entities ────────────────────────────────────────────────────────────

export interface User {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: UserRole;
  avatarUrl: string | null;
  createdAt: string;
  lastActive: string;
}

export interface VendorProfile {
  id: string;
  userId: string;
  shopName: string;
  description: string | null;
  profilePicUrl: string | null;
  phone: string;
  whatsapp: string | null;
  isVerified: boolean;
  avgRating: number;
  totalReviews: number;
  isActive: boolean;
  createdAt: string;
  distance?: number;
  activeListingCount?: number;
  location?: VendorLocation;
  listings?: Listing[];
}

export interface VendorLocation {
  id: string;
  vendorId: string;
  addressText: string | null;
  city: string | null;
  state: string | null;
  country: string;
  lat: number;
  lng: number;
  updatedAt: string;
}

export interface Listing {
  id: string;
  vendorId: string;
  categoryId: number;
  fishName: string;
  taxonomyId: number | null;
  description: string | null;
  price: number;
  priceUnit: PriceUnit;
  availability: number;
  photos: string[];
  status: ListingStatus;
  viewCount: number;
  expiresAt: string;
  createdAt: string;
  vendor?: Pick<VendorProfile, 'id' | 'shopName' | 'avgRating' | 'profilePicUrl'>;
  categorySlug?: FishCategory;
  timeRemainingMs?: number;
}

export interface Review {
  id: string;
  vendorId: string;
  reviewerId: string | null;
  rating: number;
  body: string | null;
  vendorReply: string | null;
  isVisible: boolean;
  createdAt: string;
  reviewer?: Pick<User, 'id' | 'name' | 'avatarUrl'>;
}

export interface Call {
  id: string;
  callerId: string;
  vendorId: string;
  listingId: string | null;
  provider: CallProvider;
  twilioCallSid: string | null;
  durationSecs: number | null;
  status: CallStatus;
  initiatedAt: string;
  endedAt: string | null;
}

// ─── API Types ────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface ListingQuery {
  category?: FishCategory;
  lat?: number;
  lng?: number;
  radius?: number;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  q?: string;
  page?: number;
  limit?: number;
}

export interface CreateListingBody {
  fishName: string;
  categoryId: number;
  price: number;
  priceUnit: PriceUnit;
  description?: string;
  availability: number;
  taxonomyId?: number;
  photos: string[];
}

export interface InitiateCallResponse {
  callId: string;
  provider: CallProvider;
  twilioToken?: string;
}

// ─── GeoJSON for Map ──────────────────────────────────────────────────────────

export interface VendorGeoFeature {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: {
    vendorId: string;
    shopName: string;
    avgRating: number;
    activeListings: number;
    profilePicUrl: string | null;
    distance: number;
  };
}

export interface VendorGeoCollection {
  type: 'FeatureCollection';
  features: VendorGeoFeature[];
}
