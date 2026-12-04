import { MapPin, Check } from 'lucide-react';
import { Button, Modal } from '@/components/common';
import { useLocationContext } from '@/contexts/LocationContext';
import styles from './LocationModal.module.css';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LocationModal({ isOpen, onClose }: LocationModalProps) {
  const {
    cities,
    selectedCity,
    setSelectedCityId,
  } = useLocationContext();

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Selecionar localização">
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Cidade</h3>
        <div className={styles.cityList}>
          {cities.map((city) => {
            const active = city.id === selectedCity.id;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => setSelectedCityId(city.id)}
                className={`${styles.optionBtn} ${active ? styles.optionActive : ''}`}
              >
                <span className={styles.optionLabel}>
                  <MapPin size={15} aria-hidden="true" />
                  <span>
                    {city.name}, {city.stateUf}
                  </span>
                </span>
                {active && <Check size={16} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>


      <div className={styles.footer}>
        <Button variant="primary" fullWidth onClick={onClose}>
          Confirmar localização
        </Button>
      </div>
    </Modal>
  );
}
