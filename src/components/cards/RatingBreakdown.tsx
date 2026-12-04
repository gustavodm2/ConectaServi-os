import { Star } from 'lucide-react';
import { Card } from '@/components/common';
import type { RatingDistribution } from '@/types/domain';
import styles from './RatingBreakdown.module.css';

interface RatingBreakdownProps {
  ratingAvg: number | null;
  ratingCount: number;
  distribution: RatingDistribution;
}

const LEVELS: Array<keyof RatingDistribution> = [5, 4, 3, 2, 1];

export function RatingBreakdown({ ratingAvg, ratingCount, distribution }: RatingBreakdownProps) {
  if (ratingCount === 0 || ratingAvg === null) {
    return (
      <Card padding="md">
        <p className={styles.emptyTitle}>Ainda sem avaliações</p>
        <p className={styles.emptyText}>
          Este profissional ainda não possui avaliações de serviços concluídos na plataforma.
        </p>
      </Card>
    );
  }

  return (
    <Card padding="md" className={styles.wrapper}>
      <div className={styles.summary}>
        <div className={styles.bigScore}>{ratingAvg.toFixed(1).replace('.', ',')}</div>
        <div className={styles.starsRow} aria-hidden="true">
          <Star size={18} className={styles.starFilled} />
          <span>de 5</span>
        </div>
        <p className={styles.total}>
          {ratingCount} {ratingCount === 1 ? 'avaliação verificada' : 'avaliações verificadas'}
        </p>
      </div>

      <ul className={styles.bars} aria-label="Distribuição das notas">
        {LEVELS.map((level) => {
          const count = distribution[level];
          const percent = ratingCount > 0 ? Math.round((count / ratingCount) * 100) : 0;

          return (
            <li key={level} className={styles.barRow}>
              <span className={styles.barLabel}>{level} ★</span>
              <div className={styles.track} aria-hidden="true">
                <div className={styles.fill} style={{ width: `${percent}%` }} />
              </div>
              <span className={styles.barCount}>{count}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
