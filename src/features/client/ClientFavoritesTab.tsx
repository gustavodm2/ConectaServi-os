import { Link } from 'react-router-dom';
import { Heart, Trash2 } from 'lucide-react';
import { ProfessionalCard } from '@/components/cards';
import { Button, EmptyState } from '@/components/common';
import { toggleFavoriteProfessional } from '@/services/clientService';
import type { PublicProfessionalSummary } from '@/types/domain';
import styles from './ClientFavoritesTab.module.css';

interface ClientFavoritesTabProps {
  clientId: string;
  favorites: PublicProfessionalSummary[];
  onChanged: () => Promise<void>;
}

export function ClientFavoritesTab({
  clientId,
  favorites,
  onChanged,
}: ClientFavoritesTabProps) {
  async function handleRemove(professionalId: string) {
    await toggleFavoriteProfessional(clientId, professionalId, true);
    await onChanged();
  }

  if (favorites.length === 0) {
    return (
      <EmptyState
        icon={<Heart size={24} />}
        title="Você ainda não favoritou profissionais"
        description="Ao explorar perfis, clique em Favoritar para salvar profissionais de confiança aqui."
        action={
          <Link to="/buscar">
            <Button variant="primary">Explorar profissionais</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className={styles.grid}>
      {favorites.map((prof) => (
        <div key={prof.id} className={styles.item}>
          <ProfessionalCard professional={prof} />
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<Trash2 size={14} />}
            onClick={() => void handleRemove(prof.id)}
          >
            Remover dos favoritos
          </Button>
        </div>
      ))}
    </div>
  );
}
