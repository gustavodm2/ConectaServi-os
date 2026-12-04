import { MapPin } from 'lucide-react';
import { Badge, Button, Card } from '@/components/common';
import type { ServiceItem } from '@/types/domain';
import { formatServicePrice } from '@/utils/formatters';
import styles from './ServiceCard.module.css';

interface ServiceCardProps {
  service: ServiceItem;
  onRequestQuote?: (service: ServiceItem) => void;
}

export function ServiceCard({ service, onRequestQuote }: ServiceCardProps) {
  return (
    <Card padding="md" className={styles.card}>
      <div className={styles.header}>
        <div>
          <span className={styles.category}>{service.categoryName}</span>
          <h3 className={styles.title}>{service.title}</h3>
        </div>
        <Badge tone={service.isAvailable ? 'success' : 'neutral'}>
          {service.isAvailable ? 'Disponível' : 'Pausado'}
        </Badge>
      </div>

      <p className={styles.description}>{service.description}</p>

      {service.imageUrls.length > 0 && (
        <div className={styles.thumbs}>
          {service.imageUrls.slice(0, 3).map((url) => (
            <img key={url} src={url} alt={service.title} className={styles.thumb} loading="lazy" />
          ))}
        </div>
      )}

      <div className={styles.footer}>
        <div>
          <p className={styles.price}>{formatServicePrice(service.pricingType, service.priceCents)}</p>
          <span className={styles.region}>
            <MapPin size={13} aria-hidden="true" />
            <span>{service.serviceRegion}</span>
          </span>
        </div>

        {onRequestQuote && (
          <Button
            size="sm"
            variant="accent"
            disabled={!service.isAvailable}
            onClick={() => onRequestQuote(service)}
          >
            Solicitar orçamento
          </Button>
        )}
      </div>
    </Card>
  );
}
