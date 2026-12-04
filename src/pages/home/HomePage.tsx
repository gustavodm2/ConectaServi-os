import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Search, UserCheck } from 'lucide-react';
import { ProfessionalCard } from '@/components/cards';
import { Badge, Button, Card, CategoryIcon, EmptyState, Input, Skeleton } from '@/components/common';
import { LocationModal } from '@/components/layout/LocationModal';
import { BRAND_CONFIG } from '@/config/brand';
import { useLocationContext } from '@/contexts/LocationContext';
import {
  getHomeDiscoverySections,
  listActiveCategories,
  listPopularServiceSuggestions,
} from '@/services/professionalsService';
import type {
  PopularServiceSuggestion,
  PublicProfessionalSummary,
  ServiceCategory,
} from '@/types/domain';
import styles from './HomePage.module.css';

interface DiscoverySectionProps {
  title: string;
  subtitle: string;
  items: PublicProfessionalSummary[];
  isLoading: boolean;
  viewAllTo: string;
  emptyTitle: string;
  emptyDescription: string;
}

function DiscoverySection({
  title,
  subtitle,
  items,
  isLoading,
  viewAllTo,
  emptyTitle,
  emptyDescription,
}: DiscoverySectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>{title}</h2>
          <p className={styles.sectionSubtitle}>{subtitle}</p>
        </div>
        <Link to={viewAllTo} className={styles.sectionLink}>
          <span>Ver todos</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <div className={styles.cardsGrid}>
          {[0, 1].map((idx) => (
            <Card key={idx} padding="md">
              <Skeleton height="20px" width="60%" />
              <div className={styles.skeletonSpacer} />
              <Skeleton height="14px" width="90%" />
              <div className={styles.skeletonSpacer} />
              <Skeleton height="14px" width="45%" />
            </Card>
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className={styles.cardsGrid}>
          {items.map((professional) => (
            <ProfessionalCard key={professional.id} professional={professional} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<UserCheck size={22} />}
          title={emptyTitle}
          description={emptyDescription}
          action={
            <Link to="/profissional/painel">
              <Button variant="secondary" size="sm">
                Sou profissional e quero me cadastrar
              </Button>
            </Link>
          }
        />
      )}
    </section>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { selectedCity, selectedNeighborhood } = useLocationContext();

  const [query, setQuery] = useState('');
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [popularServices, setPopularServices] = useState<PopularServiceSuggestion[]>([]);
  const [recommended, setRecommended] = useState<PublicProfessionalSummary[]>([]);
  const [topRated, setTopRated] = useState<PublicProfessionalSummary[]>([]);
  const [nearby, setNearby] = useState<PublicProfessionalSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    Promise.all([
      listActiveCategories(),
      listPopularServiceSuggestions(),
      getHomeDiscoverySections(selectedCity.id),
    ])
      .then(([cats, popular, sections]) => {
        if (!active) return;
        setCategories(cats);
        setPopularServices(popular);
        setRecommended(sections.recommended);
        setTopRated(sections.topRated);
        setNearby(sections.nearby);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCity.id]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    params.set('cidade', selectedCity.id);
    if (selectedNeighborhood) params.set('bairro', selectedNeighborhood.id);
    navigate(`/buscar?${params.toString()}`);
  }

  const locationSummary = selectedNeighborhood
    ? `${selectedNeighborhood.name}, ${selectedCity.name} - ${selectedCity.stateUf}`
    : `${selectedCity.name} - ${selectedCity.stateUf}`;

  return (
    <div className="container">
      <section className={styles.hero}>
        <span className={styles.eyebrow}>Serviços locais com reputação verificável</span>
        <div className={styles.heroTopRow}>
          <button
            type="button"
            className={styles.locationBtn}
            onClick={() => setLocationModalOpen(true)}
          >
            <MapPin size={15} aria-hidden="true" />
            <span>Atendimento em: {locationSummary}</span>
            <span className={styles.changeLink}>Alterar</span>
          </button>

          <Link to="/entrar" className={styles.profileShortcut}>
            Acessar minha conta
          </Link>
        </div>

        <h1 className={styles.title}>
          Encontre profissionais de confiança em {selectedCity.name}
        </h1>
        <p className={styles.subtitle}>
          {BRAND_CONFIG.name}: compare avaliações verificadas de clientes, veja trabalhos anteriores e
          solicite orçamento direto com o profissional.
        </p>

        <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="O que você precisa? Ex.: instalar chuveiro, pintor..."
            aria-label="Buscar por nome do serviço ou tipo de profissional"
            leftIcon={<Search size={18} />}
            className={styles.searchInput}
          />
          <Button type="submit" variant="accent" size="md">
            Buscar
          </Button>
        </form>

        <div className={styles.popularWrap}>
          <span className={styles.popularLabel}>Buscas populares:</span>
          <div className={styles.popularChips}>
            {popularServices.map((item) => (
              <Link
                key={item.id}
                to={`/buscar?q=${encodeURIComponent(item.query)}&categoria=${encodeURIComponent(item.categorySlug)}&cidade=${encodeURIComponent(selectedCity.id)}`}
                className={styles.popularChip}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section} aria-label="Categorias de serviços">
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>Categorias de serviços</h2>
            <p className={styles.sectionSubtitle}>Escolha uma especialidade para filtrar profissionais</p>
          </div>
        </div>

        <div className={styles.categoriesGrid}>
          {categories.map((category) => (
            <Link
              key={category.id}
              to={`/buscar?categoria=${encodeURIComponent(category.slug)}&cidade=${encodeURIComponent(selectedCity.id)}`}
              className={styles.categoryCard}
            >
              <span className={styles.categoryIconBox}>
                <CategoryIcon name={category.iconName} size={22} />
              </span>
              <span className={styles.categoryName}>{category.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <DiscoverySection
        title="Profissionais recomendados"
        subtitle={`Destaques disponíveis para atendimento em ${selectedCity.name}`}
        items={recommended}
        isLoading={isLoading}
        viewAllTo={`/buscar?cidade=${encodeURIComponent(selectedCity.id)}&ordem=relevant`}
        emptyTitle="Nenhum profissional listado nesta região ainda"
        emptyDescription="Novos profissionais podem aparecer aqui conforme ampliamos o atendimento nesta região."
      />

      <DiscoverySection
        title="Mais bem avaliados"
        subtitle="Classificação baseada exclusivamente em avaliações reais de serviços concluídos"
        items={topRated}
        isLoading={isLoading}
        viewAllTo={`/buscar?cidade=${encodeURIComponent(selectedCity.id)}&ordem=best_rated`}
        emptyTitle="Ainda não há avaliações registradas"
        emptyDescription="Não exibimos notas fictícias. Os profissionais com melhores avaliações reais aparecerão aqui."
      />

      <DiscoverySection
        title="Profissionais próximos"
        subtitle={
          selectedNeighborhood
            ? `Profissionais que atendem ${selectedNeighborhood.name} e região`
            : `Profissionais atuando em ${selectedCity.name}`
        }
        items={nearby}
        isLoading={isLoading}
        viewAllTo={`/buscar?cidade=${encodeURIComponent(selectedCity.id)}${selectedNeighborhood ? `&bairro=${encodeURIComponent(selectedNeighborhood.id)}` : ''}`}
        emptyTitle="Sem profissionais próximos carregados no momento"
        emptyDescription="Amplie o bairro ou altere a cidade para encontrar profissionais disponíveis."
      />

      <Card padding="lg" className={styles.ctaCard}>
        <div className={styles.ctaContent}>
          <Badge tone="success">Para profissionais autônomos</Badge>
          <h2 className={styles.ctaTitle}>Oferece serviços na sua cidade?</h2>
          <p className={styles.ctaText}>
            Crie seu perfil profissional gratuito, divulgue seus trabalhos e construa sua reputação com
            avaliações reais de clientes. Não exige CNPJ.
          </p>
        </div>
        <Link to="/profissional/painel">
          <Button variant="primary">Acessar área do profissional</Button>
        </Link>
      </Card>

      <LocationModal isOpen={locationModalOpen} onClose={() => setLocationModalOpen(false)} />
    </div>
  );
}
