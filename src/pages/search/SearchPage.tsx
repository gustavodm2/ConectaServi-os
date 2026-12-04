import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, SlidersHorizontal, UserSearch, X } from 'lucide-react';
import { ProfessionalCard } from '@/components/cards';
import { Button, Card, EmptyState, Input, Modal, Skeleton } from '@/components/common';
import { useLocationContext } from '@/contexts/LocationContext';
import { useDebounce } from '@/hooks/useDebounce';
import {
  listActiveCategories,
  listNeighborhoodsByCity,
  searchProfessionals,
} from '@/services/professionalsService';
import type {
  AttendanceType,
  Neighborhood,
  PriceRangeFilter,
  ProfessionalSearchFilters,
  ProfessionalSortOption,
  PublicProfessionalSummary,
  ServiceCategory,
} from '@/types/domain';
import styles from './SearchPage.module.css';

interface FiltersPanelProps {
  filters: ProfessionalSearchFilters;
  categories: ServiceCategory[];
  neighborhoods: Neighborhood[];
  cities: Array<{ id: string; name: string; stateUf: string }>;
  onChange: (patch: Partial<ProfessionalSearchFilters>) => void;
  onReset: () => void;
}

function FiltersPanel({
  filters,
  categories,
  neighborhoods,
  cities,
  onChange,
  onReset,
}: FiltersPanelProps) {
  return (
    <div className={styles.filterGroupList}>
      <div className={styles.filterField}>
        <label htmlFor="filter-category" className={styles.filterLabel}>
          Categoria
        </label>
        <select
          id="filter-category"
          className={styles.select}
          value={filters.categorySlug}
          onChange={(e) => onChange({ categorySlug: e.target.value })}
        >
          <option value="">Todas as categorias</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.filterField}>
        <label htmlFor="filter-city" className={styles.filterLabel}>
          Cidade
        </label>
        <select
          id="filter-city"
          className={styles.select}
          value={filters.cityId}
          onChange={(e) => onChange({ cityId: e.target.value, neighborhoodId: '' })}
        >
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}, {city.stateUf}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.filterField}>
        <label htmlFor="filter-neighborhood" className={styles.filterLabel}>
          Bairro
        </label>
        <select
          id="filter-neighborhood"
          className={styles.select}
          value={filters.neighborhoodId}
          onChange={(e) => onChange({ neighborhoodId: e.target.value })}
        >
          <option value="">Todos os bairros</option>
          {neighborhoods.map((nb) => (
            <option key={nb.id} value={nb.id}>
              {nb.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.filterField}>
        <label htmlFor="filter-rating" className={styles.filterLabel}>
          Avaliação mínima
        </label>
        <select
          id="filter-rating"
          className={styles.select}
          value={filters.minRating ?? ''}
          onChange={(e) =>
            onChange({ minRating: e.target.value ? Number(e.target.value) : null })
          }
        >
          <option value="">Qualquer avaliação</option>
          <option value="4.5">4,5 estrelas ou mais</option>
          <option value="4">4,0 estrelas ou mais</option>
          <option value="3">3,0 estrelas ou mais</option>
        </select>
      </div>

      <div className={styles.filterField}>
        <label htmlFor="filter-price" className={styles.filterLabel}>
          Faixa de preço
        </label>
        <select
          id="filter-price"
          className={styles.select}
          value={filters.priceRange}
          onChange={(e) => onChange({ priceRange: e.target.value as PriceRangeFilter })}
        >
          <option value="all">Qualquer faixa</option>
          <option value="up_to_150">Até R$ 150</option>
          <option value="150_to_400">De R$ 150 a R$ 400</option>
          <option value="above_400">Acima de R$ 400</option>
        </select>
      </div>

      <div className={styles.filterField}>
        <label htmlFor="filter-attendance" className={styles.filterLabel}>
          Tipo de atendimento
        </label>
        <select
          id="filter-attendance"
          className={styles.select}
          value={filters.attendanceType}
          onChange={(e) => onChange({ attendanceType: e.target.value as AttendanceType | 'all' })}
        >
          <option value="all">Presencial ou remoto</option>
          <option value="in_person">Somente presencial</option>
          <option value="remote">Somente remoto</option>
          <option value="both">Presencial e remoto</option>
        </select>
      </div>

      <label className={styles.checkboxRow}>
        <input
          type="checkbox"
          checked={filters.onlyAvailable}
          onChange={(e) => onChange({ onlyAvailable: e.target.checked })}
        />
        <span>Somente profissionais disponíveis</span>
      </label>

      <Button variant="ghost" size="sm" onClick={onReset} leftIcon={<X size={14} />}>
        Limpar filtros
      </Button>
    </div>
  );
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { cities, selectedCity } = useLocationContext();

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [results, setResults] = useState<PublicProfessionalSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [backendConfigured, setBackendConfigured] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') ?? '');
  const debouncedSearch = useDebounce(searchInput, 250);

  const filters: ProfessionalSearchFilters = useMemo(
    () => ({
      query: searchParams.get('q') ?? '',
      categorySlug: searchParams.get('categoria') ?? '',
      cityId: searchParams.get('cidade') ?? selectedCity.id,
      neighborhoodId: searchParams.get('bairro') ?? '',
      minRating: searchParams.get('nota') ? Number(searchParams.get('nota')) : null,
      priceRange: (searchParams.get('preco') as PriceRangeFilter) || 'all',
      attendanceType: (searchParams.get('atendimento') as AttendanceType | 'all') || 'all',
      onlyAvailable: searchParams.get('disponivel') === '1',
      sortBy: (searchParams.get('ordem') as ProfessionalSortOption) || 'relevant',
    }),
    [searchParams, selectedCity.id],
  );

  function updateFilters(patch: Partial<ProfessionalSearchFilters>) {
    const next: ProfessionalSearchFilters = { ...filters, ...patch };
    const params = new URLSearchParams();

    if (next.query.trim()) params.set('q', next.query.trim());
    if (next.categorySlug) params.set('categoria', next.categorySlug);
    if (next.cityId) params.set('cidade', next.cityId);
    if (next.neighborhoodId) params.set('bairro', next.neighborhoodId);
    if (next.minRating !== null) params.set('nota', String(next.minRating));
    if (next.priceRange !== 'all') params.set('preco', next.priceRange);
    if (next.attendanceType !== 'all') params.set('atendimento', next.attendanceType);
    if (next.onlyAvailable) params.set('disponivel', '1');
    if (next.sortBy !== 'relevant') params.set('ordem', next.sortBy);

    setSearchParams(params, { replace: true });
  }

  function resetFilters() {
    setSearchInput('');
    setSearchParams({ cidade: selectedCity.id }, { replace: true });
  }

  useEffect(() => {
    if (debouncedSearch !== filters.query) {
      updateFilters({ query: debouncedSearch });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    listActiveCategories().then(setCategories);
  }, []);

  useEffect(() => {
    listNeighborhoodsByCity(filters.cityId).then(setNeighborhoods);
  }, [filters.cityId]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage(null);

    searchProfessionals(filters)
      .then((res) => {
        if (!active) return;
        setResults(res.items);
        setTotal(res.total);
        setBackendConfigured(res.backendConfigured);
      })
      .catch(() => {
        if (!active) return;
        setErrorMessage('Não foi possível consultar profissionais no momento. Tente novamente.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  const activeFilterCount = [
    filters.categorySlug,
    filters.neighborhoodId,
    filters.minRating !== null ? 'rating' : '',
    filters.priceRange !== 'all' ? filters.priceRange : '',
    filters.attendanceType !== 'all' ? filters.attendanceType : '',
    filters.onlyAvailable ? 'avail' : '',
  ].filter(Boolean).length;

  return (
    <div className="container">
      <div className={styles.headerBlock}>
        <h1 className={styles.title}>Buscar profissionais</h1>
        <p className={styles.subtitle}>
          Filtre por especialidade, cidade, bairro, avaliação real e faixa de preço.
        </p>

        <div className={styles.toolbar}>
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Nome do serviço ou profissional..."
            aria-label="Pesquisar serviço ou profissional"
            leftIcon={<Search size={18} />}
            className={styles.searchField}
          />

          <div className={styles.toolbarActions}>
            <Button
              variant="secondary"
              size="md"
              className={styles.mobileFilterBtn}
              leftIcon={<SlidersHorizontal size={16} />}
              onClick={() => setMobileFiltersOpen(true)}
            >
              Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Button>

            <div className={styles.sortWrap}>
              <label htmlFor="sort-select" className="sr-only">
                Ordenar por
              </label>
              <select
                id="sort-select"
                className={styles.select}
                value={filters.sortBy}
                onChange={(e) =>
                  updateFilters({ sortBy: e.target.value as ProfessionalSortOption })
                }
              >
                <option value="relevant">Mais relevantes</option>
                <option value="best_rated">Melhor avaliação</option>
                <option value="most_reviewed">Maior número de avaliações</option>
                <option value="lowest_price">Menor preço</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.layout}>
        <aside className={styles.sidebar} aria-label="Filtros de busca">
          <Card padding="md">
            <div className={styles.sidebarTitleRow}>
              <Filter size={16} aria-hidden="true" />
              <h2 className={styles.sidebarTitle}>Filtros</h2>
            </div>
            <FiltersPanel
              filters={filters}
              categories={categories}
              neighborhoods={neighborhoods}
              cities={cities}
              onChange={updateFilters}
              onReset={resetFilters}
            />
          </Card>
        </aside>

        <section className={styles.resultsArea} aria-label="Resultados da busca">
          <div className={styles.resultsHeader}>
            <span className={styles.resultsCount}>
              {isLoading
                ? 'Buscando profissionais...'
                : `${total} ${total === 1 ? 'profissional encontrado' : 'profissionais encontrados'}`}
            </span>
          </div>

          {errorMessage && (
            <EmptyState
              icon={<UserSearch size={24} />}
              title="Erro ao carregar resultados"
              description={errorMessage}
              action={
                <Button variant="primary" onClick={() => updateFilters({})}>
                  Tentar novamente
                </Button>
              }
            />
          )}

          {!errorMessage && isLoading && (
            <div className={styles.resultsGrid}>
              {[0, 1, 2, 3].map((idx) => (
                <Card key={idx} padding="md">
                  <Skeleton height="20px" width="55%" />
                  <div className={styles.skeletonSpacer} />
                  <Skeleton height="14px" width="85%" />
                  <div className={styles.skeletonSpacer} />
                  <Skeleton height="14px" width="40%" />
                </Card>
              ))}
            </div>
          )}

          {!errorMessage && !isLoading && results.length > 0 && (
            <div className={styles.resultsGrid}>
              {results.map((professional) => (
                <ProfessionalCard key={professional.id} professional={professional} />
              ))}
            </div>
          )}

          {!errorMessage && !isLoading && results.length === 0 && (
            <EmptyState
              icon={<UserSearch size={24} />}
              title={
                backendConfigured
                  ? 'Nenhum profissional encontrado para estes filtros'
                  : 'Nenhum profissional disponível no momento'
              }
              description={
                backendConfigured
                  ? 'Tente ajustar a categoria, remover o filtro de bairro ou ampliar a busca.'
                  : 'Amplie os filtros ou escolha outra localização para continuar a busca.'
              }
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Limpar filtros
                </Button>
              }
            />
          )}
        </section>
      </div>

      <Modal
        isOpen={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filtrar profissionais"
      >
        <FiltersPanel
          filters={filters}
          categories={categories}
          neighborhoods={neighborhoods}
          cities={cities}
          onChange={updateFilters}
          onReset={resetFilters}
        />
        <div className={styles.modalFooter}>
          <Button variant="primary" fullWidth onClick={() => setMobileFiltersOpen(false)}>
            Ver resultados
          </Button>
        </div>
      </Modal>
    </div>
  );
}
