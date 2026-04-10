export type UserRole      = 'buyer' | 'vendor' | 'admin';
export type FishCategory  = 'aquarium' | 'sea' | 'river';
export type PriceUnit     = 'per_fish' | 'per_pair' | 'per_lot';
export type ListingStatus = 'active' | 'expired' | 'deleted';
export type CallStatus    = 'initiated' | 'answered' | 'missed' | 'failed';
export type CallProvider  = 'webrtc' | 'twilio';

export interface NearbyVendorQuery {
  lat: number;
  lng: number;
  radius: number;
  category?: FishCategory;
  minRating?: number;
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

export interface VendorGeoFeatureProperties {
  vendorId: string;
  shopName: string;
  avgRating: number;
  activeListings: number;
  profilePicUrl: string | null;
  distance: number;
}

export interface VendorGeoCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    geometry: { type: 'Point'; coordinates: [number, number] };
    properties: VendorGeoFeatureProperties;
  }>;
}
