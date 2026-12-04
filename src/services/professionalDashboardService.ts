import { getSupabaseClient } from '@/integrations/supabase/client';
import type { QuotationStatus } from '@/integrations/supabase/types';
import { createSignedAttachmentUrl } from '@/services/storageService';
import type {
  AttendanceType,
  AvailabilityStatus,
  PreferredPeriod,
  PricingType,
  RatingDistribution,
  RequestStatus,
  ReviewItem,
} from '@/types/domain';
import { buildRatingDistribution } from '@/services/professionalsService';

export interface OwnProfessionalProfile {
  id: string;
  profileId: string;
  displayName: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  bio: string;
  experienceYears: number | null;
  cityId: string | null;
  neighborhoodId: string | null;
  serviceAreaDescription: string;
  attendanceType: AttendanceType;
  availabilityStatus: AvailabilityStatus;
  showWhatsappPublicly: boolean;
  publicWhatsapp: string | null;
  profileWhatsapp: string | null;
  isVerified: boolean;
  ratingAvg: number | null;
  ratingCount: number;
  profileViews: number;
  categoryIds: string[];
}

export interface ManagedServiceItem {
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
  isActive: boolean;
  images: Array<{ id: string; storagePath: string }>;
}

export interface RequestQuotationItem {
  id: string;
  amountCents: number;
  estimatedDeadline: string;
  notes: string | null;
  status: QuotationStatus;
  createdAt: string;
}

export interface RequestHistoryItem {
  id: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  createdAt: string;
}

export interface ReceivedServiceRequest {
  id: string;
  clientId: string;
  serviceId: string | null;
  title: string;
  description: string;
  addressSummary: string;
  desiredDate: string | null;
  preferredPeriod: PreferredPeriod;
  additionalNotes: string | null;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  attachmentUrls: string[];
  quotations: RequestQuotationItem[];
  history: RequestHistoryItem[];
}

export interface ProfessionalDashboardBundle {
  profile: OwnProfessionalProfile;
  services: ManagedServiceItem[];
  requests: ReceivedServiceRequest[];
  reviews: ReviewItem[];
  ratingDistribution: RatingDistribution;
}

export async function loadProfessionalDashboard(
  userId: string,
): Promise<ProfessionalDashboardBundle> {
  const client = getSupabaseClient();

  const [{ data: profRow, error: profError }, { data: baseProfile }] = await Promise.all([
    client
      .from('professional_profiles')
      .select(
        'id, profile_id, display_name, avatar_url, cover_url, bio, experience_years, city_id, neighborhood_id, service_area_description, attendance_type, availability_status, show_whatsapp_publicly, public_whatsapp, is_verified, rating_avg, rating_count, profile_views',
      )
      .eq('profile_id', userId)
      .maybeSingle(),
    client.from('profiles').select('whatsapp, full_name').eq('id', userId).maybeSingle(),
  ]);

  if (profError) {
    throw new Error('Não foi possível carregar o perfil profissional.');
  }

  let activeProf = profRow;

  // Garante criação do registro caso o usuário tenha sido promovido ou não tenha completado onboarding
  if (!activeProf) {
    const { data: created, error: createError } = await client
      .from('professional_profiles')
      .insert({
        profile_id: userId,
        display_name: baseProfile?.full_name || 'Profissional',
      })
      .select(
        'id, profile_id, display_name, avatar_url, cover_url, bio, experience_years, city_id, neighborhood_id, service_area_description, attendance_type, availability_status, show_whatsapp_publicly, public_whatsapp, is_verified, rating_avg, rating_count, profile_views',
      )
      .single();

    if (createError || !created) {
      throw new Error('Não foi possível inicializar o perfil profissional.');
    }
    activeProf = created;
  }

  const [
    { data: profCats },
    { data: servicesData },
    { data: requestsData },
    { data: reviewsData },
  ] = await Promise.all([
    client
      .from('professional_categories')
      .select('category_id, is_primary')
      .eq('professional_id', activeProf.id),
    client
      .from('services')
      .select(
        'id, professional_id, category_id, title, description, pricing_type, price_cents, service_region, is_available, is_active, category:service_categories(name), service_images(id, storage_path, sort_order)',
      )
      .eq('professional_id', activeProf.id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false }),
    client
      .from('service_requests')
      .select(
        'id, client_id, service_id, title, description, address_summary, desired_date, preferred_period, additional_notes, status, created_at, updated_at, request_images(storage_path), quotations(id, amount_cents, estimated_deadline, notes, status, created_at), request_status_history(id, from_status, to_status, created_at)',
      )
      .eq('professional_id', activeProf.id)
      .order('created_at', { ascending: false }),
    client.rpc('get_public_professional_reviews', { p_professional_id: activeProf.id }),
  ]);

  const sortedCategories = [...(profCats ?? [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary),
  );

  const services: ManagedServiceItem[] = (servicesData ?? []).map((row) => {
    const typed = row as unknown as {
      id: string;
      professional_id: string;
      category_id: string;
      title: string;
      description: string;
      pricing_type: PricingType;
      price_cents: number | null;
      service_region: string;
      is_available: boolean;
      is_active: boolean;
      category: { name: string } | null;
      service_images: Array<{ id: string; storage_path: string; sort_order: number }>;
    };

    return {
      id: typed.id,
      professionalId: typed.professional_id,
      categoryId: typed.category_id,
      categoryName: typed.category?.name ?? 'Categoria',
      title: typed.title,
      description: typed.description,
      pricingType: typed.pricing_type,
      priceCents: typed.price_cents,
      serviceRegion: typed.service_region,
      isAvailable: typed.is_available,
      isActive: typed.is_active,
      images: (typed.service_images ?? [])
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((img) => ({ id: img.id, storagePath: img.storage_path })),
    };
  });

  const rawRequests = (requestsData ?? []) as unknown as Array<{
    id: string;
    client_id: string;
    service_id: string | null;
    title: string;
    description: string;
    address_summary: string;
    desired_date: string | null;
    preferred_period: PreferredPeriod;
    additional_notes: string | null;
    status: RequestStatus;
    created_at: string;
    updated_at: string;
    request_images: Array<{ storage_path: string }>;
    quotations: Array<{
      id: string;
      amount_cents: number;
      estimated_deadline: string;
      notes: string | null;
      status: QuotationStatus;
      created_at: string;
    }>;
    request_status_history: Array<{
      id: string;
      from_status: RequestStatus | null;
      to_status: RequestStatus;
      created_at: string;
    }>;
  }>;

  const requests: ReceivedServiceRequest[] = await Promise.all(
    rawRequests.map(async (req) => {
      const signedUrls = await Promise.all(
        (req.request_images ?? []).map((img) => createSignedAttachmentUrl(img.storage_path)),
      );

      return {
        id: req.id,
        clientId: req.client_id,
        serviceId: req.service_id,
        title: req.title,
        description: req.description,
        addressSummary: req.address_summary,
        desiredDate: req.desired_date,
        preferredPeriod: req.preferred_period,
        additionalNotes: req.additional_notes,
        status: req.status,
        createdAt: req.created_at,
        updatedAt: req.updated_at,
        attachmentUrls: signedUrls.filter((u): u is string => Boolean(u)),
        quotations: (req.quotations ?? [])
          .map((q) => ({
            id: q.id,
            amountCents: q.amount_cents,
            estimatedDeadline: q.estimated_deadline,
            notes: q.notes,
            status: q.status,
            createdAt: q.created_at,
          }))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        history: (req.request_status_history ?? [])
          .map((h) => ({
            id: h.id,
            fromStatus: h.from_status,
            toStatus: h.to_status,
            createdAt: h.created_at,
          }))
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      };
    }),
  );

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
    profile: {
      id: activeProf.id,
      profileId: activeProf.profile_id,
      displayName: activeProf.display_name,
      avatarUrl: activeProf.avatar_url,
      coverUrl: activeProf.cover_url,
      bio: activeProf.bio,
      experienceYears: activeProf.experience_years,
      cityId: activeProf.city_id,
      neighborhoodId: activeProf.neighborhood_id,
      serviceAreaDescription: activeProf.service_area_description,
      attendanceType: activeProf.attendance_type,
      availabilityStatus: activeProf.availability_status,
      showWhatsappPublicly: activeProf.show_whatsapp_publicly,
      publicWhatsapp: activeProf.public_whatsapp,
      profileWhatsapp: baseProfile?.whatsapp ?? null,
      isVerified: activeProf.is_verified,
      ratingAvg: activeProf.rating_avg !== null ? Number(activeProf.rating_avg) : null,
      ratingCount: activeProf.rating_count,
      profileViews: activeProf.profile_views,
      categoryIds: sortedCategories.map((c) => c.category_id),
    },
    services,
    requests,
    reviews,
    ratingDistribution: buildRatingDistribution(reviews),
  };
}

export async function saveProfessionalProfile(
  professionalId: string,
  profileId: string,
  payload: {
    displayName: string;
    bio: string;
    experienceYears: number | null;
    cityId: string | null;
    neighborhoodId: string | null;
    serviceAreaDescription: string;
    attendanceType: AttendanceType;
    availabilityStatus: AvailabilityStatus;
    showWhatsappPublicly: boolean;
    publicWhatsapp: string | null;
    avatarUrl: string | null;
    coverUrl: string | null;
    categoryIds: string[];
  },
): Promise<void> {
  const client = getSupabaseClient();

  const sanitizedWhatsapp = payload.publicWhatsapp
    ? payload.publicWhatsapp.replace(/\D/g, '')
    : null;

  const { error: updateProfError } = await client
    .from('professional_profiles')
    .update({
      display_name: payload.displayName.trim(),
      bio: payload.bio.trim(),
      experience_years: payload.experienceYears,
      city_id: payload.cityId,
      neighborhood_id: payload.neighborhoodId,
      service_area_description: payload.serviceAreaDescription.trim(),
      attendance_type: payload.attendanceType,
      availability_status: payload.availabilityStatus,
      show_whatsapp_publicly: payload.showWhatsappPublicly,
      public_whatsapp: payload.showWhatsappPublicly ? sanitizedWhatsapp : null,
      avatar_url: payload.avatarUrl,
      cover_url: payload.coverUrl,
    })
    .eq('id', professionalId);

  if (updateProfError) {
    throw new Error('Não foi possível atualizar o perfil profissional.');
  }

  // Sincroniza avatar e localização básica no perfil principal
  await client
    .from('profiles')
    .update({
      avatar_url: payload.avatarUrl,
      city_id: payload.cityId,
      neighborhood_id: payload.neighborhoodId,
      ...(sanitizedWhatsapp ? { whatsapp: sanitizedWhatsapp } : {}),
    })
    .eq('id', profileId);

  // Atualiza categorias de atuação
  await client
    .from('professional_categories')
    .delete()
    .eq('professional_id', professionalId);

  if (payload.categoryIds.length > 0) {
    const { error: catError } = await client.from('professional_categories').insert(
      payload.categoryIds.map((categoryId, idx) => ({
        professional_id: professionalId,
        category_id: categoryId,
        is_primary: idx === 0,
      })),
    );
    if (catError) {
      throw new Error('Perfil salvo, mas não foi possível atualizar as categorias.');
    }
  }
}

export async function upsertProfessionalService(
  professionalId: string,
  payload: {
    id?: string;
    title: string;
    categoryId: string;
    description: string;
    pricingType: PricingType;
    priceCents: number | null;
    serviceRegion: string;
    isAvailable: boolean;
    newImageUrls?: string[];
  },
): Promise<string> {
  const client = getSupabaseClient();
  const normalizedPrice = payload.pricingType === 'quote' ? null : payload.priceCents;

  let serviceId = payload.id;

  if (serviceId) {
    const { error } = await client
      .from('services')
      .update({
        title: payload.title.trim(),
        category_id: payload.categoryId,
        description: payload.description.trim(),
        pricing_type: payload.pricingType,
        price_cents: normalizedPrice,
        service_region: payload.serviceRegion.trim(),
        is_available: payload.isAvailable,
      })
      .eq('id', serviceId)
      .eq('professional_id', professionalId);

    if (error) {
      throw new Error('Não foi possível atualizar o serviço.');
    }
  } else {
    const { data, error } = await client
      .from('services')
      .insert({
        professional_id: professionalId,
        category_id: payload.categoryId,
        title: payload.title.trim(),
        description: payload.description.trim(),
        pricing_type: payload.pricingType,
        price_cents: normalizedPrice,
        service_region: payload.serviceRegion.trim(),
        is_available: payload.isAvailable,
        is_active: true,
      })
      .select('id')
      .single();

    if (error || !data) {
      throw new Error('Não foi possível cadastrar o serviço.');
    }
    serviceId = data.id;
  }

  if (payload.newImageUrls && payload.newImageUrls.length > 0) {
    await client.from('service_images').insert(
      payload.newImageUrls.map((url, idx) => ({
        service_id: serviceId!,
        professional_id: professionalId,
        storage_path: url,
        is_cover: idx === 0,
        sort_order: idx,
      })),
    );
  }

  return serviceId;
}

export async function toggleServiceActiveState(
  serviceId: string,
  isActive: boolean,
): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client
    .from('services')
    .update({ is_active: isActive })
    .eq('id', serviceId);

  if (error) {
    throw new Error('Não foi possível alterar o estado do serviço.');
  }
}

export async function softDeleteService(serviceId: string): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client
    .from('services')
    .update({
      is_active: false,
      is_available: false,
      deleted_at: new Date().toISOString(),
    })
    .eq('id', serviceId);

  if (error) {
    throw new Error('Não foi possível excluir o serviço.');
  }
}

export async function removeServiceImage(imageId: string): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.from('service_images').delete().eq('id', imageId);
  if (error) {
    throw new Error('Não foi possível remover a imagem do serviço.');
  }
}

export async function updateProfessionalRequestStatus(
  requestId: string,
  nextStatus: Extract<RequestStatus, 'viewed' | 'rejected' | 'in_progress' | 'completed'>,
): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client
    .from('service_requests')
    .update({ status: nextStatus })
    .eq('id', requestId);

  if (error) {
    throw new Error('Não foi possível atualizar o status da solicitação.');
  }
}

export async function sendRequestQuotation(payload: {
  requestId: string;
  professionalId: string;
  amountCents: number;
  estimatedDeadline: string;
  notes?: string;
}): Promise<void> {
  const client = getSupabaseClient();

  const { error: quoteError } = await client.from('quotations').insert({
    request_id: payload.requestId,
    professional_id: payload.professionalId,
    amount_cents: payload.amountCents,
    estimated_deadline: payload.estimatedDeadline.trim(),
    notes: payload.notes?.trim() || null,
  });

  if (quoteError) {
    throw new Error('Não foi possível enviar o orçamento.');
  }

  const { error: statusError } = await client
    .from('service_requests')
    .update({ status: 'quoted' })
    .eq('id', payload.requestId);

  if (statusError) {
    throw new Error('Orçamento criado, mas houve falha ao atualizar o status do pedido.');
  }
}
