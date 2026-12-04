export type UserRole = 'client' | 'professional' | 'admin';

export type AccountStatus = 'active' | 'suspended';

export type AttendanceType = 'in_person' | 'remote' | 'both';

export type AvailabilityStatus = 'available' | 'busy' | 'unavailable';

export type PricingType = 'fixed' | 'starting_at' | 'hourly' | 'quote';

export type RequestStatus =
  | 'pending'
  | 'viewed'
  | 'quoted'
  | 'accepted'
  | 'rejected'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type PreferredPeriod = 'morning' | 'afternoon' | 'evening' | 'flexible';

export type ModerationStatus = 'published' | 'hidden' | 'removed';

export type ProfessionalSortOption =
  | 'relevant'
  | 'best_rated'
  | 'most_reviewed'
  | 'lowest_price';

export type PriceRangeFilter = 'all' | 'up_to_150' | '150_to_400' | 'above_400';

export interface City {
  id: string;
  name: string;
  stateUf: string;
  isActive: boolean;
}

export interface Neighborhood {
  id: string;
  cityId: string;
  name: string;
  isActive: boolean;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  iconName: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface PopularServiceSuggestion {
  id: string;
  label: string;
  categorySlug: string;
  query: string;
}

export interface PublicProfessionalSummary {
  id: string;
  profileId: string;
  displayName: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  primaryCategory: string;
  categories: string[];
  bio: string;
  cityName: string;
  stateUf: string;
  neighborhoodName: string | null;
  attendanceType: AttendanceType;
  availabilityStatus: AvailabilityStatus;
  isVerified: boolean;
  ratingAvg: number | null;
  ratingCount: number;
  startingPriceCents: number | null;
  servicesPreview: string[];
  memberSince: string;
}

export interface ServiceItem {
  id: string;
  professionalId: string;
  categoryId: string;
  categoryName: string;
  title: string;
  description: string;
  pricingType: PricingType;
  priceCents: number | null;
  serviceRegion: string;
  isAvailable: boolean;
  imageUrls: string[];
}

export interface ReviewItem {
  id: string;
  requestId: string;
  clientName: string;
  clientAvatarUrl: string | null;
  overallRating: number;
  qualityRating: number;
  punctualityRating: number;
  communicationRating: number;
  valueRating: number;
  comment: string | null;
  photoUrls: string[];
  createdAt: string;
}

export interface RatingDistribution {
  5: number;
  4: number;
  3: number;
  2: number;
  1: number;
}

export interface ProfessionalProfileDetail extends PublicProfessionalSummary {
  serviceAreaDescription: string;
  whatsapp: string | null;
  showWhatsappPublicly: boolean;
  galleryUrls: string[];
  services: ServiceItem[];
  reviews: ReviewItem[];
  ratingDistribution: RatingDistribution;
}

export interface ProfessionalSearchFilters {
  query: string;
  categorySlug: string;
  cityId: string;
  neighborhoodId: string;
  minRating: number | null;
  priceRange: PriceRangeFilter;
  attendanceType: AttendanceType | 'all';
  onlyAvailable: boolean;
  sortBy: ProfessionalSortOption;
}
