import { Lock, Star } from 'lucide-react';
import { RatingBreakdown, ReviewCard } from '@/components/cards';
import { Card, EmptyState } from '@/components/common';
import { buildMonthlyRatingEvolution } from '@/features/professionals/validation';
import type { RatingDistribution, ReviewItem } from '@/types/domain';
import styles from './ReputationPanel.module.css';

interface ReputationPanelProps {
  ratingAvg: number | null;
  ratingCount: number;
  distribution: RatingDistribution;
  reviews: ReviewItem[];
}

export function ReputationPanel({
  ratingAvg,
  ratingCount,
  distribution,
  reviews,
}: ReputationPanelProps) {
  const evolution = buildMonthlyRatingEvolution(reviews);

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.title}>Sua reputação na plataforma</h2>
          <p className={styles.subtitle}>
            As notas são calculadas automaticamente a partir de avaliações reais de serviços concluídos.
          </p>
        </div>
      </div>

      <RatingBreakdown
        ratingAvg={ratingAvg}
        ratingCount={ratingCount}
        distribution={distribution}
      />

      <div className={styles.integrityNote}>
        <Lock size={15} aria-hidden="true" />
        <span>
          Para garantir a confiança dos clientes, avaliações publicadas não podem ser editadas ou excluídas pelo profissional.
        </span>
      </div>

      {evolution.length >= 2 && (
        <Card padding="md">
          <h3 className={styles.sectionTitle}>Evolução mensal da nota</h3>
          <div className={styles.evolutionGrid}>
            {evolution.map((point) => (
              <div key={point.monthKey} className={styles.evolutionItem}>
                <span className={styles.evolutionMonth}>{point.label}</span>
                <strong className={styles.evolutionScore}>
                  {point.average.toFixed(1).replace('.', ',')} ★
                </strong>
                <span className={styles.evolutionCount}>
                  {point.count} {point.count === 1 ? 'avaliação' : 'avaliações'}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {reviews.length === 0 ? (
        <EmptyState
          icon={<Star size={24} />}
          title="Ainda sem avaliações recebidas"
          description="Após concluir um serviço pela plataforma, o cliente poderá avaliar seu atendimento."
        />
      ) : (
        <div className={styles.reviewsList}>
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      )}
    </div>
  );
}
