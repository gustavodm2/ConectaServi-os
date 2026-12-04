import { Star } from 'lucide-react';
import styles from './RatingDisplay.module.css';

interface RatingDisplayProps {
  ratingAvg: number | null;
  ratingCount: number;
  compact?: boolean;
}

/**
 * Exibe a reputação do profissional de forma transparente.
 * Nunca exibe nota fictícia para novos profissionais.
 */
export function RatingDisplay({ ratingAvg, ratingCount, compact = false }: RatingDisplayProps) {
  if (ratingCount === 0 || ratingAvg === null) {
    return (
      <span className={styles.unrated}>
        <Star size={14} aria-hidden="true" />
        <span>Ainda sem avaliações</span>
      </span>
    );
  }

  return (
    <span className={styles.rated} aria-label={`Nota ${ratingAvg.toFixed(1)} de 5 em ${ratingCount} avaliações`}>
      <Star size={15} className={styles.starFilled} aria-hidden="true" />
      <strong className={styles.score}>{ratingAvg.toFixed(1).replace('.', ',')}</strong>
      <span className={styles.count}>
        ({ratingCount} {compact ? '' : ratingCount === 1 ? 'avaliação' : 'avaliações'})
      </span>
    </span>
  );
}
