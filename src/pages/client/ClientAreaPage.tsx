import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ClipboardList, Heart, UserCog } from 'lucide-react';
import { Button, Card, EmptyState, Skeleton } from '@/components/common';
import { useAuthContext } from '@/contexts/AuthContext';
import { ClientAccountForm } from '@/features/client/ClientAccountForm';
import { ClientFavoritesTab } from '@/features/client/ClientFavoritesTab';
import { ClientRequestsTab } from '@/features/client/ClientRequestsTab';
import {
  listClientRequests,
  listFavoriteProfessionals,
  type ClientRequestItem,
} from '@/services/clientService';
import type { PublicProfessionalSummary } from '@/types/domain';
import styles from './ClientAreaPage.module.css';

type ClientTab = 'requests' | 'favorites' | 'account';

export function ClientAreaPage() {
  const { user } = useAuthContext();
  const [activeTab, setActiveTab] = useState<ClientTab>('requests');
  const [requests, setRequests] = useState<ClientRequestItem[]>([]);
  const [favorites, setFavorites] = useState<PublicProfessionalSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    setErrorMessage(null);
    try {
      const [reqs, favs] = await Promise.all([
        listClientRequests(user.id),
        listFavoriteProfessionals(user.id),
      ]);
      setRequests(reqs);
      setFavorites(favs);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível carregar sua área pessoal.',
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
          <Skeleton height="28px" width="40%" />
          <div style={{ height: 12 }} />
          <Skeleton height="120px" width="100%" />
        </Card>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="container">
        <EmptyState
          icon={<AlertCircle size={24} />}
          title="Erro ao carregar área do cliente"
          description={errorMessage}
          action={
            <Button variant="primary" onClick={() => void reload()}>
              Tentar novamente
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="container">
      <div className={styles.headerBlock}>
        <h1 className={styles.title}>Minha área</h1>
        <p className={styles.subtitle}>
          Acompanhe seus pedidos, orçamentos recebidos, favoritos e dados da conta.
        </p>
      </div>

      <nav className={styles.tabs} aria-label="Seções da área do cliente">
        <button
          type="button"
          onClick={() => setActiveTab('requests')}
          className={`${styles.tabBtn} ${activeTab === 'requests' ? styles.tabActive : ''}`}
        >
          <ClipboardList size={16} aria-hidden="true" />
          <span>Solicitações ({requests.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('favorites')}
          className={`${styles.tabBtn} ${activeTab === 'favorites' ? styles.tabActive : ''}`}
        >
          <Heart size={16} aria-hidden="true" />
          <span>Favoritos ({favorites.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('account')}
          className={`${styles.tabBtn} ${activeTab === 'account' ? styles.tabActive : ''}`}
        >
          <UserCog size={16} aria-hidden="true" />
          <span>Meus dados</span>
        </button>
      </nav>

      {activeTab === 'requests' && (
        <ClientRequestsTab requests={requests} onChanged={reload} />
      )}
      {activeTab === 'favorites' && user && (
        <ClientFavoritesTab clientId={user.id} favorites={favorites} onChanged={reload} />
      )}
      {activeTab === 'account' && <ClientAccountForm />}
    </div>
  );
}
