import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck } from 'lucide-react';
import { Avatar, Badge, Card, RatingDisplay } from '@/components/common';
import type { PublicProfessionalSummary } from '@/types/domain';
import { formatAvailabilityLabel, formatCurrencyFromCents } from '@/utils/formatters';
import styles from './ProfessionalCard.module.css';

interface ProfessionalCardProps {
  professional: PublicProfessionalSummary;
}

const AVAILABILITY_TONE = {
  available: 'success',
  busy: 'warning',
  unavailable: 'neutral',
} as const;

export function ProfessionalCard({ professional }: ProfessionalCardProps) {
  const locationLabel = professional.neighborhoodName
    ? `${professional.neighborhoodName}, ${professional.cityName} - ${professional.stateUf}`
    : `${professional.cityName} - ${professional.stateUf}`;

  return (
    <Link to={`/profissionais/${professional.id}`} className={styles.link}>
      <Card interactive padding="md" className={styles.card}>
        <div className={styles.top}>
          <Avatar src={professional.avatarUrl} name={professional.displayName} size="md" />
          <div className={styles.identity}>
            <div className={styles.nameRow}>
              <h3 className={styles.name}>{professional.displayName}</h3>
              {professional.isVerified && (
                <Badge tone="primary" icon={<ShieldCheck size={12} aria-hidden="true" />}>
                  Verificado
                </Badge>
              )}
            </div>
            <p className={styles.category}>{professional.primaryCategory}</p>
            <div className={styles.metaRow}>
              <RatingDisplay
                ratingAvg={professional.ratingAvg}
                ratingCount={professional.ratingCount}
                compact
              />
            </div>
          </div>
        </div>

        <p className={styles.bio}>{professional.bio}</p>

        {professional.servicesPreview.length > 0 && (
          <ul className={styles.services} aria-label="Serviços oferecidos">
            {professional.servicesPreview.slice(0, 3).map((serviceTitle) => (
              <li key={serviceTitle} className={styles.serviceChip}>
                {serviceTitle}
              </li>
            ))}
          </ul>
        )}

        <div className={styles.footer}>
          <span className={styles.location}>
            <MapPin size={14} aria-hidden="true" />
            <span>{locationLabel}</span>
          </span>

          <div className={styles.footerRight}>
            {professional.startingPriceCents !== null && (
              <span className={styles.price}>
                A partir de {formatCurrencyFromCents(professional.startingPriceCents)}
              </span>
            )}
            <Badge tone={AVAILABILITY_TONE[professional.availabilityStatus]}>
              {formatAvailabilityLabel(professional.availabilityStatus)}
            </Badge>
          </div>
        </div>
      </Card>
    </Link>
  );
}
