import type { City, Neighborhood, PopularServiceSuggestion, ServiceCategory } from '@/types/domain';

/**
 * Catálogo inicial de referência da plataforma (espelhado para o seed.sql na Fase 3).
 * Contém apenas taxonomia de categorias, sugestões de busca e localizações iniciais.
 */
export const REFERENCE_CITIES: City[] = [
  { id: 'city-sp-sao-paulo', name: 'São Paulo', stateUf: 'SP', isActive: true },
  { id: 'city-sp-campinas', name: 'Campinas', stateUf: 'SP', isActive: true },
  { id: 'city-mg-belo-horizonte', name: 'Belo Horizonte', stateUf: 'MG', isActive: true },
  { id: 'city-pr-curitiba', name: 'Curitiba', stateUf: 'PR', isActive: true },
  { id: 'city-rj-rio-de-janeiro', name: 'Rio de Janeiro', stateUf: 'RJ', isActive: true },
];

export const REFERENCE_NEIGHBORHOODS: Neighborhood[] = [
  { id: 'nb-sp-pinheiros', cityId: 'city-sp-sao-paulo', name: 'Pinheiros', isActive: true },
  { id: 'nb-sp-moema', cityId: 'city-sp-sao-paulo', name: 'Moema', isActive: true },
  { id: 'nb-sp-tatuape', cityId: 'city-sp-sao-paulo', name: 'Tatuapé', isActive: true },
  { id: 'nb-sp-perdizes', cityId: 'city-sp-sao-paulo', name: 'Perdizes', isActive: true },
  { id: 'nb-sp-vila-mariana', cityId: 'city-sp-sao-paulo', name: 'Vila Mariana', isActive: true },
  { id: 'nb-cps-cambui', cityId: 'city-sp-campinas', name: 'Cambuí', isActive: true },
  { id: 'nb-cps-barao-geraldo', cityId: 'city-sp-campinas', name: 'Barão Geraldo', isActive: true },
  { id: 'nb-bh-savassi', cityId: 'city-mg-belo-horizonte', name: 'Savassi', isActive: true },
  { id: 'nb-bh-pampulha', cityId: 'city-mg-belo-horizonte', name: 'Pampulha', isActive: true },
  { id: 'nb-cwb-batel', cityId: 'city-pr-curitiba', name: 'Batel', isActive: true },
  { id: 'nb-cwb-agua-verde', cityId: 'city-pr-curitiba', name: 'Água Verde', isActive: true },
  { id: 'nb-rj-tijuca', cityId: 'city-rj-rio-de-janeiro', name: 'Tijuca', isActive: true },
  { id: 'nb-rj-botafogo', cityId: 'city-rj-rio-de-janeiro', name: 'Botafogo', isActive: true },
];

export const REFERENCE_CATEGORIES: ServiceCategory[] = [
  {
    id: 'cat-eletricista',
    name: 'Eletricista',
    slug: 'eletricista',
    iconName: 'Zap',
    description: 'Instalações elétricas, tomadas, disjuntores e chuveiros',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'cat-encanador',
    name: 'Encanador',
    slug: 'encanador',
    iconName: 'Droplets',
    description: 'Vazamentos, registros, torneiras, pias e hidráulica geral',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'cat-pedreiro',
    name: 'Pedreiro',
    slug: 'pedreiro',
    iconName: 'Hammer',
    description: 'Alvenaria, pisos, revestimentos e pequenos reparos',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'cat-pintor',
    name: 'Pintor',
    slug: 'pintor',
    iconName: 'Paintbrush',
    description: 'Pintura residencial, textura, massa corrida e fachadas',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'cat-mecanico',
    name: 'Mecânico',
    slug: 'mecanico',
    iconName: 'Wrench',
    description: 'Revisão automotiva, freios, suspensão e socorro mecânico',
    sortOrder: 5,
    isActive: true,
  },
  {
    id: 'cat-informatica',
    name: 'Informática',
    slug: 'informatica',
    iconName: 'Laptop',
    description: 'Manutenção de notebooks, PCs, redes Wi-Fi e formatação',
    sortOrder: 6,
    isActive: true,
  },
  {
    id: 'cat-limpeza',
    name: 'Limpeza',
    slug: 'limpeza',
    iconName: 'Sparkles',
    description: 'Diaristas, limpeza pós-obra e higienização residencial',
    sortOrder: 7,
    isActive: true,
  },
  {
    id: 'cat-jardinagem',
    name: 'Jardinagem',
    slug: 'jardinagem',
    iconName: 'Trees',
    description: 'Poda, corte de grama, paisagismo e manutenção de jardins',
    sortOrder: 8,
    isActive: true,
  },
  {
    id: 'cat-reformas',
    name: 'Reformas',
    slug: 'reformas',
    iconName: 'Building2',
    description: 'Reformas completas, drywall, gesso e acabamento',
    sortOrder: 9,
    isActive: true,
  },
  {
    id: 'cat-instalacoes',
    name: 'Instalações',
    slug: 'instalacoes',
    iconName: 'Settings2',
    description: 'Ar-condicionado, suporte de TV, móveis e eletrodomésticos',
    sortOrder: 10,
    isActive: true,
  },
];

export const POPULAR_SERVICE_SUGGESTIONS: PopularServiceSuggestion[] = [
  {
    id: 'pop-1',
    label: 'Instalar chuveiro',
    categorySlug: 'eletricista',
    query: 'Instalar chuveiro',
  },
  {
    id: 'pop-2',
    label: 'Consertar tomada',
    categorySlug: 'eletricista',
    query: 'Consertar tomada',
  },
  {
    id: 'pop-3',
    label: 'Pintar uma parede',
    categorySlug: 'pintor',
    query: 'Pintar parede',
  },
  {
    id: 'pop-4',
    label: 'Montar guarda-roupa',
    categorySlug: 'instalacoes',
    query: 'Montar guarda-roupa',
  },
  {
    id: 'pop-5',
    label: 'Consertar computador',
    categorySlug: 'informatica',
    query: 'Consertar computador',
  },
  {
    id: 'pop-6',
    label: 'Reparo de vazamento',
    categorySlug: 'encanador',
    query: 'Vazamento',
  },
];
