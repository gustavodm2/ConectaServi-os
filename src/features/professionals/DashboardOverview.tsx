import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Eye,
  PlusCircle,
  Star,
  Wrench,
} from 'lucide-react';
import { Button, Card, RatingDisplay } from '@/components/common';
import type {
  ManagedServiceItem,
  OwnProfessionalProfile,
  ReceivedServiceRequest,
} from '@/services/professionalDashboardService';
import styles from './DashboardOverview.module.css';

interface DashboardOverviewProps {
  profile: OwnProfessionalProfile;
  services: ManagedServiceItem[];
  requests: ReceivedServiceRequest[];
  onNavigateTab: (tab: 'services' | 'requests' | 'reputation' | 'profile') => void;
}

export function DashboardOverview({
  profile,
  services,
  requests,
  onNavigateTab,
}: DashboardOverviewProps) {
  const pendingCount = requests.filter((r) => r.status === 'pending' || r.status === 'viewed').length;
  const inProgressCount = requests.filter(
    (r) => r.status === 'accepted' || r.status === 'in_progress',
  ).length;
  const completedCount = requests.filter((r) => r.status === 'completed').length;
  const activeServicesCount = services.filter((s) => s.isActive).length;

  return (
    <div className={styles.wrapper}>
      <div className={styles.metricsGrid}>
        <Card padding="md">
          <div className={styles.metricTop}>
            <ClipboardList size={18} className={styles.iconPrimary} aria-hidden="true" />
            <span className={styles.metricLabel}>Solicitações recebidas</span>
          </div>
          <p className={styles.metricValue}>{requests.length}</p>
        </Card>

        <Card padding="md">
          <div className={styles.metricTop}>
            <Clock size={18} className={styles.iconWarning} aria-hidden="true" />
            <span className={styles.metricLabel}>Pendentes</span>
          </div>
          <p className={styles.metricValue}>{pendingCount}</p>
        </Card>

        <Card padding="md">
          <div className={styles.metricTop}>
            <Wrench size={18} className={styles.iconInfo} aria-hidden="true" />
            <span className={styles.metricLabel}>Em andamento</span>
          </div>
          <p className={styles.metricValue}>{inProgressCount}</p>
        </Card>

        <Card padding="md">
          <div className={styles.metricTop}>
            <CheckCircle2 size={18} className={styles.iconSuccess} aria-hidden="true" />
            <span className={styles.metricLabel}>Concluídos</span>
          </div>
          <p className={styles.metricValue}>{completedCount}</p>
        </Card>

        <Card padding="md">
          <div className={styles.metricTop}>
            <Star size={18} className={styles.iconStar} aria-hidden="true" />
            <span className={styles.metricLabel}>Reputação</span>
          </div>
          <div className={styles.ratingBox}>
            <RatingDisplay ratingAvg={profile.ratingAvg} ratingCount={profile.ratingCount} />
          </div>
        </Card>

        <Card padding="md">
          <div className={styles.metricTop}>
            <Eye size={18} className={styles.iconMuted} aria-hidden="true" />
            <span className={styles.metricLabel}>Visualizações do perfil</span>
          </div>
          <p className={styles.metricValue}>{profile.profileViews}</p>
        </Card>
      </div>

      <Card padding="md" className={styles.shortcutsCard}>
        <div>
          <h2 className={styles.shortcutsTitle}>Atalhos rápidos</h2>
          <p className={styles.shortcutsSubtitle}>
            Você possui {activeServicesCount} {activeServicesCount === 1 ? 'serviço ativo' : 'serviços ativos'}{' '}
            visíveis no seu perfil público.
          </p>
        </div>

        <div className={styles.shortcutsActions}>
          <Button
            variant="accent"
            leftIcon={<PlusCircle size={16} />}
            onClick={() => onNavigateTab('services')}
          >
            Cadastrar serviço
          </Button>

          <Button variant="secondary" onClick={() => onNavigateTab('requests')}>
            Ver solicitações ({pendingCount} pendentes)
          </Button>

          <Link to={`/profissionais/${profile.id}`}>
            <Button variant="ghost" leftIcon={<ExternalLink size={16} />}>
              Ver perfil público
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
