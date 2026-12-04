import { describe, expect, it } from 'vitest';
import { buildRatingDistribution, filterAndSortProfessionals } from './professionalsService';
import type { ProfessionalSearchFilters, ReviewItem } from '@/types/domain';

const DEFAULT_FILTERS: ProfessionalSearchFilters = {
  query: '',
  categorySlug: '',
  cityId: 'city-sp-sao-paulo',
  neighborhoodId: '',
  minRating: null,
  priceRange: 'all',
  attendanceType: 'all',
  onlyAvailable: false,
  sortBy: 'relevant',
};

const SAMPLE_ROWS = [
  {
    id: 'p1',
    profile_id: 'u1',
    display_name: 'Carlos Elétrica',
    avatar_url: null,
    cover_url: null,
    bio: 'Instalação residencial e disjuntores',
    service_area_description: 'Pinheiros',
    attendance_type: 'in_person' as const,
    availability_status: 'available' as const,
    show_whatsapp_publicly: true,
    public_whatsapp: '11999991111',
    is_verified: true,
    rating_avg: 4.9,
    rating_count: 15,
    created_at: '2026-01-01T00:00:00Z',
    city: { id: 'city-sp-sao-paulo', name: 'São Paulo', state_uf: 'SP' },
    neighborhood: { id: 'nb-sp-pinheiros', name: 'Pinheiros' },
    professional_categories: [
      { is_primary: true, category: { id: 'cat-eletricista', name: 'Eletricista', slug: 'eletricista' } },
    ],
    services: [
      {
        id: 's1',
        professional_id: 'p1',
        category_id: 'cat-eletricista',
        title: 'Instalar chuveiro',
        description: 'Troca e instalação segura',
        pricing_type: 'fixed' as const,
        price_cents: 12000,
        service_region: 'Pinheiros',
        is_available: true,
        is_active: true,
        deleted_at: null,
        category: { name: 'Eletricista' },
        service_images: [],
      },
    ],
  },
  {
    id: 'p2',
    profile_id: 'u2',
    display_name: 'Ana Pinturas',
    avatar_url: null,
    cover_url: null,
    bio: 'Pintura interna e massa corrida',
    service_area_description: 'Moema',
    attendance_type: 'both' as const,
    availability_status: 'busy' as const,
    show_whatsapp_publicly: false,
    public_whatsapp: null,
    is_verified: false,
    rating_avg: null,
    rating_count: 0,
    created_at: '2026-02-01T00:00:00Z',
    city: { id: 'city-sp-sao-paulo', name: 'São Paulo', state_uf: 'SP' },
    neighborhood: { id: 'nb-sp-moema', name: 'Moema' },
    professional_categories: [
      { is_primary: true, category: { id: 'cat-pintor', name: 'Pintor', slug: 'pintor' } },
    ],
    services: [
      {
        id: 's2',
        professional_id: 'p2',
        category_id: 'cat-pintor',
        title: 'Pintar quarto',
        description: 'Acabamento fino',
        pricing_type: 'starting_at' as const,
        price_cents: 25000,
        service_region: 'Moema',
        is_available: true,
        is_active: true,
        deleted_at: null,
        category: { name: 'Pintor' },
        service_images: [],
      },
    ],
  },
];

describe('professionalsService pure query helpers', () => {
  it('filtra por termo de serviço, categoria e disponibilidade', () => {
    const byQuery = filterAndSortProfessionals(SAMPLE_ROWS, {
      ...DEFAULT_FILTERS,
      query: 'chuveiro',
    });
    expect(byQuery).toHaveLength(1);
    expect(byQuery[0].id).toBe('p1');

    const onlyAvail = filterAndSortProfessionals(SAMPLE_ROWS, {
      ...DEFAULT_FILTERS,
      onlyAvailable: true,
    });
    expect(onlyAvail).toHaveLength(1);
    expect(onlyAvail[0].id).toBe('p1');
  });

  it('ordena por menor preço e por melhor avaliação', () => {
    const byBest = filterAndSortProfessionals(SAMPLE_ROWS, {
      ...DEFAULT_FILTERS,
      sortBy: 'best_rated',
    });
    expect(byBest[0].id).toBe('p1');
    expect(byBest[1].ratingAvg).toBeNull();

    const byPrice = filterAndSortProfessionals(SAMPLE_ROWS, {
      ...DEFAULT_FILTERS,
      sortBy: 'lowest_price',
    });
    expect(byPrice[0].id).toBe('p1');
    expect(byPrice[1].id).toBe('p2');
  });

  it('calcula distribuição de notas corretamente', () => {
    const reviews: ReviewItem[] = [
      {
        id: 'r1',
        requestId: 'req1',
        clientName: 'João',
        clientAvatarUrl: null,
        overallRating: 5,
        qualityRating: 5,
        punctualityRating: 5,
        communicationRating: 5,
        valueRating: 5,
        comment: null,
        photoUrls: [],
        createdAt: '2026-02-10T00:00:00Z',
      },
      {
        id: 'r2',
        requestId: 'req2',
        clientName: 'Maria',
        clientAvatarUrl: null,
        overallRating: 4,
        qualityRating: 4,
        punctualityRating: 4,
        communicationRating: 5,
        valueRating: 4,
        comment: 'Muito bom',
        photoUrls: [],
        createdAt: '2026-02-11T00:00:00Z',
      },
    ];

    expect(buildRatingDistribution(reviews)).toEqual({
      5: 1,
      4: 1,
      3: 0,
      2: 0,
      1: 0,
    });
  });
});
