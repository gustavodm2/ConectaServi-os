import { Star } from 'lucide-react';
import { Avatar, Card } from '@/components/common';
import type { ReviewItem } from '@/types/domain';
import styles from './ReviewCard.module.css';

interface ReviewCardProps {
  review: ReviewItem;
}

export function ReviewCard({ review }: ReviewCardProps) {
  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(review.createdAt));

  return (
    <Card padding="md" className={styles.card}>
      <div className={styles.header}>
        <div className={styles.author}>
          <Avatar src={review.clientAvatarUrl} name={review.clientName} size="sm" />
          <div>
            <p className={styles.name}>{review.clientName}</p>
            <span className={styles.date}>{formattedDate}</span>
          </div>
        </div>

        <span className={styles.score} aria-label={`Nota ${review.overallRating} de 5`}>
          <Star size={14} className={styles.star} aria-hidden="true" />
          <span>{review.overallRating.toFixed(1).replace('.', ',')}</span>
        </span>
      </div>

      <dl className={styles.criteria}>
        <div>
          <dt>Qualidade</dt>
          <dd>{review.qualityRating}/5</dd>
        </div>
        <div>
          <dt>Pontualidade</dt>
          <dd>{review.punctualityRating}/5</dd>
        </div>
        <div>
          <dt>Atendimento</dt>
          <dd>{review.communicationRating}/5</dd>
        </div>
        <div>
          <dt>Custo-benefício</dt>
          <dd>{review.valueRating}/5</dd>
        </div>
      </dl>

      {review.comment && <p className={styles.comment}>{review.comment}</p>}

      {review.photoUrls.length > 0 && (
        <div className={styles.photos}>
          {review.photoUrls.map((url) => (
            <img key={url} src={url} alt="Foto do serviço avaliado" className={styles.photo} loading="lazy" />
          ))}
        </div>
      )}
    </Card>
  );
}
