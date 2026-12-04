import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  Star,
  UserCog,
  Wrench,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Skeleton } from '@/components/common';
import { useAuthContext } from '@/contexts/AuthContext';
import { DashboardOverview } from '@/features/professionals/DashboardOverview';
import { ProfileSettingsForm } from '@/features/professionals/ProfileSettingsForm';
import { ReputationPanel } from '@/features/professionals/ReputationPanel';
import { RequestsManager } from '@/features/professionals/RequestsManager';
import { ServicesManager } from '@/features/professionals/ServicesManager';
import {
  loadProfessionalDashboard,
  type ProfessionalDashboardBundle,
} from '@/services/professionalDashboardService';
import styles from './ProfessionalDashboardPage.module.css';

type DashboardTab = 'overview' | 'services' | 'requests' | 'reputation' | 'profile';

export function ProfessionalDashboardPage() {
  const { user, refreshProfile } = useAuthContext();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [bundle, setBundle] = useState<ProfessionalDashboardBundle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    setErrorMessage(null);
    try {
      const loaded = await loadProfessionalDashboard(user.id);
      setBundle(loaded);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível carregar os dados do painel.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (isLoading) {
    return (
      <div className="container">
        <Card padding="lg">
          <Skeleton height="28px" width="45%" />
          <div style={{ height: 12 }} />
          <Skeleton height="16px" width="75%" />
          <div style={{ height: 12 }} />
          <Skeleton height="120px" width="100%" />
        </Card>
      </div>
    );
  }

  if (errorMessage || !bundle) {
    return (
      <div className="container">
        <EmptyState
          icon={<AlertCircle size={24} />}
          title="Erro ao carregar painel profissional"
          description={errorMessage || 'Tente recarregar a página.'}
          action={
            <Button variant="primary" onClick={() => void reload()}>
              Tentar novamente
            </Button>
          }
        />
      </div>
    );
  }

  const tabs: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Resumo', icon: LayoutDashboard },
    { id: 'services', label: `Serviços (${bundle.services.length})`, icon: Wrench },
    { id: 'requests', label: `Solicitações (${bundle.requests.length})`, icon: ClipboardList },
    { id: 'reputation', label: 'Reputação', icon: Star },
    { id: 'profile', label: 'Meu perfil', icon: UserCog },
  ];

  return (
    <div className="container">
      <div className={styles.headerBlock}>
        <div>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{bundle.profile.displayName}</h1>
            {bundle.profile.isVerified && <Badge tone="primary">Verificado</Badge>}
          </div>
          <p className={styles.subtitle}>Painel de gestão profissional</p>
        </div>

        <Link to={`/profissionais/${bundle.profile.id}`}>
          <Button variant="secondary" size="sm" leftIcon={<ExternalLink size={15} />}>
            Ver perfil público
          </Button>
        </Link>
      </div>

      <nav className={styles.tabs} aria-label="Seções do painel profissional">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`${styles.tabBtn} ${activeTab === id ? styles.tabActive : ''}`}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className={styles.content}>
        {activeTab === 'overview' && (
          <DashboardOverview
            profile={bundle.profile}
            services={bundle.services}
            requests={bundle.requests}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'services' && user && (
          <ServicesManager
            professionalId={bundle.profile.id}
            userId={user.id}
            services={bundle.services}
            onChanged={reload}
          />
        )}

        {activeTab === 'requests' && (
          <RequestsManager
            professionalId={bundle.profile.id}
            requests={bundle.requests}
            onChanged={reload}
          />
        )}

        {activeTab === 'reputation' && (
          <ReputationPanel
            ratingAvg={bundle.profile.ratingAvg}
            ratingCount={bundle.profile.ratingCount}
            distribution={bundle.ratingDistribution}
            reviews={bundle.reviews}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileSettingsForm
            profile={bundle.profile}
            onSaved={async () => {
              await reload();
              await refreshProfile();
            }}
          />
        )}
      </div>
    </div>
  );
}
