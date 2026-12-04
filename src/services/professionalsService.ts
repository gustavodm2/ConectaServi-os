import {
  POPULAR_SERVICE_SUGGESTIONS,
  REFERENCE_CATEGORIES,
  REFERENCE_CITIES,
  REFERENCE_NEIGHBORHOODS,
} from '@/data/referenceCatalog';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import type {
  City,
  Neighborhood,
  PopularServiceSuggestion,
  ProfessionalProfileDetail,
  ProfessionalSearchFilters,
  PublicProfessionalSummary,
  RatingDistribution,
  ReviewItem,
  ServiceCategory,
  ServiceItem,
} from '@/types/domain';

export interface SearchProfessionalsResult {
  items: PublicProfessionalSummary[];
  total: number;
  backendConfigured: boolean;
}

export interface ProfessionalDetailResult {
  professional: ProfessionalProfileDetail | null;
  backendConfigured: boolean;
}

interface RawProfessionalRow {
  id: string;
  profile_id: string;
  display_name: string;
  avatar_url: string | null;
  cover_url: string | null;
  bio: string;
  service_area_description: string;
  attendance_type: PublicProfessionalSummary['attendanceType'];
  availability_status: PublicProfessionalSummary['availabilityStatus'];
  show_whatsapp_publicly: boolean;
  public_whatsapp: string | null;
  is_verified: boolean;
  rating_avg: number | null;
  rating_count: number;
  created_at: string;
  city: { id: string; name: string; state_uf: string } | null;
  neighborhood: { id: string; name: string } | null;
  professional_categories: Array<{
    is_primary: boolean;
    category: { id: string; name: string; slug: string } | null;
  }>;
  services: Array<{
    id: string;
    professional_id: string;
    category_id: string;
    title: string;
    description: string;
    pricing_type: ServiceItem['pricingType'];
    price_cents: number | null;
    service_region: string;
    is_available: boolean;
    is_active: boolean;
    deleted_at: string | null;
    category: { name: string } | null;
    service_images: Array<{ storage_path: string; sort_order: number }>;
  }>;
}

const PROFESSIONAL_SELECT = `
  id,
  profile_id,
  display_name,
  avatar_url,
  cover_url,
  bio,
  service_area_description,
  attendance_type,
  availability_status,
  show_whatsapp_publicly,
  public_whatsapp,
  is_verified,
  rating_avg,
  rating_count,
  created_at,
  city:cities(id, name, state_uf),
  neighborhood:neighborhoods(id, name),
  professional_categories(
    is_primary,
    category:service_categories(id, name, slug)
  ),
  services(
    id,
    professional_id,
    category_id,
    title,
    description,
    pricing_type,
    price_cents,
    service_region,
    is_available,
    is_active,
    deleted_at,
    category:service_categories(name),
    service_images(storage_path, sort_order)
  )
`;

function mapToSummary(row: RawProfessionalRow): PublicProfessionalSummary {
  const activeServices = (row.services ?? []).filter((s) => s.is_active && !s.deleted_at);
  const pricedCents = activeServices
    .map((s) => s.price_cents)
    .filter((p): p is number => typeof p === 'number' && p >= 0);

  const primaryCat =
    row.professional_categories?.find((c) => c.is_primary)?.category?.name ??
    row.professional_categories?.[0]?.category?.name ??
    'Prestador de serviços';

  const categories = (row.professional_categories ?? [])
    .map((c) => c.category?.name)
    .filter((name): name is string => Boolean(name));

  return {
    id: row.id,
    profileId: row.profile_id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    coverUrl: row.cover_url,
    primaryCategory: primaryCat,
    categories,
    bio: row.bio,
    cityName: row.city?.name ?? 'Cidade não informada',
    stateUf: row.city?.state_uf ?? '',
    neighborhoodName: row.neighborhood?.name ?? null,
    attendanceType: row.attendance_type,
    availabilityStatus: row.availability_status,
    isVerified: row.is_verified,
    ratingAvg: row.rating_avg !== null ? Number(row.rating_avg) : null,
    ratingCount: row.rating_count,
    startingPriceCents: pricedCents.length > 0 ? Math.min(...pricedCents) : null,
    servicesPreview: activeServices.slice(0, 3).map((s) => s.title),
    memberSince: row.created_at,
  };
}

export function buildRatingDistribution(reviews: ReviewItem[]): RatingDistribution {
  const dist: RatingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const review of reviews) {
    const score = Math.min(5, Math.max(1, Math.round(review.overallRating))) as keyof RatingDistribution;
    dist[score] += 1;
  }
  return dist;
}

export function filterAndSortProfessionals(
  rows: RawProfessionalRow[],
  filters: ProfessionalSearchFilters,
): PublicProfessionalSummary[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  const matched = rows.filter((row) => {
    if (filters.cityId && row.city?.id !== filters.cityId) return false;
    if (filters.neighborhoodId && row.neighborhood?.id !== filters.neighborhoodId) return false;

    if (filters.categorySlug) {
      const hasCategory = row.professional_categories?.some(
        (pc) => pc.category?.slug === filters.categorySlug,
      );
      if (!hasCategory) return false;
    }

    if (filters.minRating !== null) {
      if (row.rating_avg === null || Number(row.rating_avg) < filters.minRating) return false;
    }

    if (filters.attendanceType !== 'all' && row.attendance_type !== filters.attendanceType) {
      if (row.attendance_type !== 'both') return false;
    }

    if (filters.onlyAvailable && row.availability_status !== 'available') {
      return false;
    }

    const summary = mapToSummary(row);

    if (filters.priceRange !== 'all') {
      if (summary.startingPriceCents === null) return false;
      if (filters.priceRange === 'up_to_150' && summary.startingPriceCents > 15000) return false;
      if (
        filters.priceRange === '150_to_400' &&
        (summary.startingPriceCents < 15000 || summary.startingPriceCents > 40000)
      ) {
        return false;
      }
      if (filters.priceRange === 'above_400' && summary.startingPriceCents <= 40000) return false;
    }

    if (normalizedQuery) {
      const activeServices = (row.services ?? []).filter((s) => s.is_active && !s.deleted_at);
      const haystack = [
        row.display_name,
        row.bio,
        summary.primaryCategory,
        ...summary.categories,
        ...activeServices.map((s) => `${s.title} ${s.description}`),
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) return false;
    }

    return true;
  });

  const summaries = matched.map(mapToSummary);

  summaries.sort((a, b) => {
    switch (filters.sortBy) {
      case 'best_rated':
        return (b.ratingAvg ?? -1) - (a.ratingAvg ?? -1) || b.ratingCount - a.ratingCount;
      case 'most_reviewed':
        return b.ratingCount - a.ratingCount || (b.ratingAvg ?? -1) - (a.ratingAvg ?? -1);
      case 'lowest_price': {
        const priceA = a.startingPriceCents ?? Number.MAX_SAFE_INTEGER;
        const priceB = b.startingPriceCents ?? Number.MAX_SAFE_INTEGER;
        return priceA - priceB;
      }
      case 'relevant':
      default:
        return (
          Number(b.isVerified) - Number(a.isVerified) ||
          (b.ratingAvg ?? -1) - (a.ratingAvg ?? -1) ||
          b.ratingCount - a.ratingCount
        );
    }
  });

  return summaries;
}

export async function listActiveCategories(): Promise<ServiceCategory[]> {
  if (!supabase) {
    return REFERENCE_CATEGORIES.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  const { data, error } = await supabase
    .from('service_categories')
    .select('id, name, slug, icon_name, description, sort_order, is_active')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error || !data || data.length === 0) {
    return REFERENCE_CATEGORIES.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    iconName: row.icon_name,
    description: row.description,
    sortOrder: row.sort_order,
    isActive: row.is_active,
  }));
}

export async function listPopularServiceSuggestions(): Promise<PopularServiceSuggestion[]> {
  return POPULAR_SERVICE_SUGGESTIONS;
}

export async function listCities(): Promise<City[]> {
  if (!supabase) {
    return REFERENCE_CITIES.filter((c) => c.isActive);
  }

  const { data, error } = await supabase
    .from('cities')
    .select('id, name, state_uf, is_active')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error || !data || data.length === 0) {
    return REFERENCE_CITIES.filter((c) => c.isActive);
  }

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    stateUf: row.state_uf,
    isActive: row.is_active,
  }));
}

export async function listNeighborhoodsByCity(cityId: string): Promise<Neighborhood[]> {
  if (!supabase) {
    return REFERENCE_NEIGHBORHOODS.filter((n) => n.cityId === cityId && n.isActive);
  }

  const { data, error } = await supabase
    .from('neighborhoods')
    .select('id, city_id, name, is_active')
    .eq('city_id', cityId)
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error || !data) {
    return REFERENCE_NEIGHBORHOODS.filter((n) => n.cityId === cityId && n.isActive);
  }

  return data.map((row) => ({
    id: row.id,
    cityId: row.city_id,
    name: row.name,
    isActive: row.is_active,
  }));
}

export async function searchProfessionals(
  filters: ProfessionalSearchFilters,
): Promise<SearchProfessionalsResult> {
  if (!supabase) {
    return {
      items: [],
      total: 0,
      backendConfigured: false,
    };
  }

  const { data, error } = await supabase
    .from('professional_profiles')
    .select(PROFESSIONAL_SELECT)
    .eq('is_active', true);

  if (error) {
    throw new Error('Falha ao consultar profissionais.');
  }

  const rows = (data ?? []) as unknown as RawProfessionalRow[];
  const items = filterAndSortProfessionals(rows, filters);

  return {
    items,
    total: items.length,
    backendConfigured: isSupabaseConfigured,
  };
}

export async function getHomeDiscoverySections(cityId: string): Promise<{
  recommended: PublicProfessionalSummary[];
  topRated: PublicProfessionalSummary[];
  nearby: PublicProfessionalSummary[];
  backendConfigured: boolean;
}> {
  if (!supabase) {
    return {
      recommended: [],
      topRated: [],
      nearby: [],
      backendConfigured: false,
    };
  }

  const { data, error } = await supabase
    .from('professional_profiles')
    .select(PROFESSIONAL_SELECT)
    .eq('is_active', true)
    .eq('city_id', cityId)
    .limit(24);

  if (error || !data) {
    return {
      recommended: [],
      topRated: [],
      nearby: [],
      backendConfigured: true,
    };
  }

  const rows = data as unknown as RawProfessionalRow[];
  const summaries = rows.map(mapToSummary);

  const recommended = [...summaries]
    .sort((a, b) => Number(b.isVerified) - Number(a.isVerified) || b.ratingCount - a.ratingCount)
    .slice(0, 4);

  const topRated = summaries
    .filter((s) => s.ratingAvg !== null && s.ratingCount > 0)
    .sort((a, b) => (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) || b.ratingCount - a.ratingCount)
    .slice(0, 4);

  const nearby = summaries.slice(0, 4);

  return {
    recommended,
    topRated,
    nearby,
    backendConfigured: true,
  };
}

export async function getPublicProfessionalById(
  professionalId: string,
): Promise<ProfessionalDetailResult> {
  if (!supabase) {
    return {
      professional: null,
      backendConfigured: false,
    };
  }

  const [{ data, error }, { data: reviewsData }] = await Promise.all([
    supabase
      .from('professional_profiles')
      .select(PROFESSIONAL_SELECT)
      .eq('id', professionalId)
      .eq('is_active', true)
      .maybeSingle(),
    supabase.rpc('get_public_professional_reviews', {
      p_professional_id: professionalId,
    }),
  ]);

  if (error || !data) {
    return {
      professional: null,
      backendConfigured: true,
    };
  }

  // Registro não bloqueante de visualização do perfil
  void supabase.rpc('increment_professional_view', {
    p_professional_id: professionalId,
  });

  const row = data as unknown as RawProfessionalRow;
  const summary = mapToSummary(row);

  const services: ServiceItem[] = (row.services ?? [])
    .filter((s) => s.is_active && !s.deleted_at)
    .map((s) => ({
      id: s.id,
      professionalId: s.professional_id,
      categoryId: s.category_id,
      categoryName: s.category?.name ?? summary.primaryCategory,
      title: s.title,
      description: s.description,
      pricingType: s.pricing_type,
      priceCents: s.price_cents,
      serviceRegion: s.service_region || summary.cityName,
      isAvailable: s.is_available,
      imageUrls: (s.service_images ?? [])
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((img) => img.storage_path),
    }));

  const galleryUrls = services.flatMap((s) => s.imageUrls);

  const reviews: ReviewItem[] = Array.isArray(reviewsData)
    ? reviewsData.map((r) => ({
        id: r.id,
        requestId: r.request_id,
        clientName: r.client_name,
        clientAvatarUrl: r.client_avatar_url,
        overallRating: Number(r.overall_rating),
        qualityRating: Number(r.quality_rating),
        punctualityRating: Number(r.punctuality_rating),
        communicationRating: Number(r.communication_rating),
        valueRating: Number(r.value_rating),
        comment: r.comment,
        photoUrls: r.photo_urls ?? [],
        createdAt: r.created_at,
      }))
    : [];

  return {
    professional: {
      ...summary,
      serviceAreaDescription: row.service_area_description,
      whatsapp: row.show_whatsapp_publicly ? row.public_whatsapp : null,
      showWhatsappPublicly: row.show_whatsapp_publicly,
      galleryUrls,
      services,
      reviews,
      ratingDistribution: buildRatingDistribution(reviews),
    },
    backendConfigured: true,
  };
}
