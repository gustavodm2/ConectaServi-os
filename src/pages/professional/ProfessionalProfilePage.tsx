import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  ShieldCheck,
  UserX,
  Wrench,
} from 'lucide-react';
import { RatingBreakdown, ReviewCard, ServiceCard } from '@/components/cards';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  RatingDisplay,
  Skeleton,
} from '@/components/common';
import { useAuthContext } from '@/contexts/AuthContext';
import { RequestQuoteModal } from '@/features/requests/RequestQuoteModal';
import {
  createUserReport,
  isFavoriteProfessional,
  toggleFavoriteProfessional,
} from '@/services/clientService';
import { getPublicProfessionalById } from '@/services/professionalsService';
import type { ProfessionalProfileDetail, ServiceItem } from '@/types/domain';
import { formatAvailabilityLabel } from '@/utils/formatters';
import { buildWhatsAppUrl } from '@/utils/whatsapp';
import styles from './ProfessionalProfilePage.module.css';

interface ProfessionalProfileViewProps {
  professional: ProfessionalProfileDetail;
}

export function ProfessionalProfileView({ professional }: ProfessionalProfileViewProps) {
  const { user, isAuthenticated, isSupabaseConfigured } = useAuthContext();

  const [quoteModalService, setQuoteModalService] = useState<ServiceItem | null>(null);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  const [isFavorite, setIsFavorite] = useState(false);
  const [togglingFavorite, setTogglingFavorite] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    isFavoriteProfessional(user.id, professional.id).then(setIsFavorite);
  }, [user, isSupabaseConfigured, professional.id]);

  const memberSinceFormatted = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(professional.memberSince));

  const whatsappUrl = professional.showWhatsappPublicly
    ? buildWhatsAppUrl(
        professional.whatsapp,
        `Olá ${professional.displayName}, vi seu perfil no Conecta Serviços e gostaria de solicitar um orçamento.`,
      )
    : null;

  function handleRequestQuote(service: ServiceItem | null) {
    setQuoteModalService(service);
    setQuoteModalOpen(true);
  }

  async function handleToggleFavorite() {
    if (!user || !isSupabaseConfigured) return;
    setTogglingFavorite(true);
    try {
      const next = await toggleFavoriteProfessional(user.id, professional.id, isFavorite);
      setIsFavorite(next);
    } finally {
      setTogglingFavorite(false);
    }
  }

  async function handleSubmitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !reportReason.trim()) return;
    await createUserReport({
      reporterId: user.id,
      targetType: 'professional',
      targetId: professional.id,
      reason: reportReason,
      description: reportDescription,
    });
    setReportFeedback('Denúncia registrada e encaminhada para análise da moderação.');
    setReportReason('');
    setReportDescription('');
  }

  return (
    <div className="container">
      <div className={styles.backRow}>
        <Link to="/buscar" className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Voltar para a busca</span>
        </Link>

        {isAuthenticated && isSupabaseConfigured && (
          <div className={styles.topUtilityActions}>
            <Button
              size="sm"
              variant={isFavorite ? 'primary' : 'secondary'}
              leftIcon={<Heart size={15} />}
              isLoading={togglingFavorite}
              onClick={() => void handleToggleFavorite()}
            >
              {isFavorite ? 'Favoritado' : 'Favoritar'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<Flag size={15} />}
              onClick={() => {
                setReportFeedback(null);
                setReportOpen(true);
              }}
            >
              Denunciar
            </Button>
          </div>
        )}
      </div>

      <Card padding="none" className={styles.profileCard}>
        {professional.coverUrl && (
          <img
            src={professional.coverUrl}
            alt={`Capa de ${professional.displayName}`}
            className={styles.cover}
          />
        )}

        <div className={styles.profileBody}>
          <div className={styles.headerRow}>
            <Avatar src={professional.avatarUrl} name={professional.displayName} size="xl" />
            <div className={styles.identity}>
              <div className={styles.nameRow}>
                <h1 className={styles.name}>{professional.displayName}</h1>
                {professional.isVerified && (
                  <Badge tone="primary" icon={<ShieldCheck size={13} aria-hidden="true" />}>
                    Profissional verificado
                  </Badge>
                )}
              </div>

              <p className={styles.category}>{professional.primaryCategory}</p>

              <div className={styles.metaRow}>
                <RatingDisplay
                  ratingAvg={professional.ratingAvg}
                  ratingCount={professional.ratingCount}
                />
                <Badge tone={professional.availabilityStatus === 'available' ? 'success' : 'neutral'}>
                  {formatAvailabilityLabel(professional.availabilityStatus)}
                </Badge>
              </div>
            </div>
          </div>

          <p className={styles.bio}>{professional.bio}</p>

          <div className={styles.detailsGrid}>
            <div className={styles.detailItem}>
              <MapPin size={16} aria-hidden="true" />
              <span>
                {professional.cityName} - {professional.stateUf}
                {professional.serviceAreaDescription ? ` · ${professional.serviceAreaDescription}` : ''}
              </span>
            </div>
            <div className={styles.detailItem}>
              <Calendar size={16} aria-hidden="true" />
              <span>Na plataforma desde {memberSinceFormatted}</span>
            </div>
          </div>

          <div className={styles.actionsBar}>
            <Button variant="accent" onClick={() => handleRequestQuote(null)}>
              Solicitar orçamento
            </Button>

            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.whatsappLink}
              >
                <Button variant="primary" leftIcon={<MessageCircle size={16} />}>
                  Entrar em contato pelo WhatsApp
                </Button>
              </a>
            ) : (
              <Button
                variant="secondary"
                disabled
                title="Este profissional optou por receber solicitações apenas pela plataforma"
              >
                WhatsApp oculto pelo profissional
              </Button>
            )}

            <a href="#servicos">
              <Button variant="secondary">Ver serviços</Button>
            </a>
            <a href="#avaliacoes">
              <Button variant="ghost">Ver avaliações</Button>
            </a>
          </div>
        </div>
      </Card>

      <section id="servicos" className={styles.section}>
        <h2 className={styles.sectionTitle}>Serviços oferecidos</h2>
        {professional.services.length > 0 ? (
          <div className={styles.servicesGrid}>
            {professional.services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                onRequestQuote={(item) => handleRequestQuote(item)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Wrench size={22} />}
            title="Nenhum serviço detalhado cadastrado"
            description="Você ainda pode solicitar um orçamento geral diretamente para este profissional."
          />
        )}
      </section>

      {professional.galleryUrls.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Galeria de trabalhos realizados</h2>
          <div className={styles.galleryGrid}>
            {professional.galleryUrls.map((url) => (
              <img
                key={url}
                src={url}
                alt={`Trabalho realizado por ${professional.displayName}`}
                className={styles.galleryImage}
                loading="lazy"
              />
            ))}
          </div>
        </section>
      )}

      <section id="avaliacoes" className={styles.section}>
        <h2 className={styles.sectionTitle}>Avaliações de clientes</h2>
        <RatingBreakdown
          ratingAvg={professional.ratingAvg}
          ratingCount={professional.ratingCount}
          distribution={professional.ratingDistribution}
        />

        {professional.reviews.length > 0 && (
          <div className={styles.reviewsList}>
            {professional.reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </section>

      <RequestQuoteModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        professional={professional}
        initialService={quoteModalService}
      />

      <Modal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Denunciar perfil"
      >
        {reportFeedback ? (
          <div className={styles.reportForm}>
            <p className={styles.modalText}>{reportFeedback}</p>
            <Button variant="primary" fullWidth onClick={() => setReportOpen(false)}>
              Fechar
            </Button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmitReport(e)} className={styles.reportForm}>
            <Input
              label="Motivo da denúncia"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Ex.: Informações enganosas, conduta inadequada..."
              required
            />
            <div className={styles.reportField}>
              <label htmlFor="report-desc" className={styles.reportLabel}>
                Detalhes adicionais (opcional)
              </label>
              <textarea
                id="report-desc"
                rows={3}
                className={styles.reportTextarea}
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
              />
            </div>
            <Button type="submit" variant="danger" fullWidth>
              Enviar denúncia
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
}

export function ProfessionalProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [professional, setProfessional] = useState<ProfessionalProfileDetail | null>(null);
  const [backendConfigured, setBackendConfigured] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);

    getPublicProfessionalById(id)
      .then((res) => {
        if (!active) return;
        setProfessional(res.professional);
        setBackendConfigured(res.backendConfigured);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="container">
        <Card padding="lg">
          <Skeleton height="28px" width="45%" />
          <div style={{ height: 12 }} />
          <Skeleton height="16px" width="80%" />
          <div style={{ height: 12 }} />
          <Skeleton height="16px" width="60%" />
        </Card>
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="container">
        <EmptyState
          icon={<UserX size={24} />}
          title={
            backendConfigured
              ? 'Profissional não encontrado'
              : 'Perfil disponível após conexão com o banco (Fase 3)'
          }
          description={
            backendConfigured
              ? 'O perfil solicitado não existe ou não está mais ativo na plataforma.'
              : 'A tela de perfil público já está estruturada para exibir serviços, galeria, WhatsApp seguro e avaliações reais assim que o Supabase for conectado.'
          }
          action={
            <Link to="/buscar">
              <Button variant="secondary" leftIcon={<ArrowLeft size={16} />}>
                Voltar para a busca
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return <ProfessionalProfileView professional={professional} />;
}
