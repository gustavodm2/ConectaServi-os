import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { BRAND_CONFIG } from '@/config/brand';
import { REFERENCE_CITIES, REFERENCE_NEIGHBORHOODS } from '@/data/referenceCatalog';
import type { City, Neighborhood } from '@/types/domain';

interface LocationContextValue {
  cities: City[];
  selectedCity: City;
  neighborhoodsForCity: Neighborhood[];
  selectedNeighborhood: Neighborhood | null;
  setSelectedCityId: (cityId: string) => void;
  setSelectedNeighborhoodId: (neighborhoodId: string | null) => void;
}

const LocationContext = createContext<LocationContextValue | undefined>(undefined);

const STORAGE_KEY_CITY = 'conecta:selected_city_id';
const STORAGE_KEY_NEIGHBORHOOD = 'conecta:selected_neighborhood_id';

function findInitialCity(): City {
  try {
    const savedId = window.localStorage.getItem(STORAGE_KEY_CITY);
    if (savedId) {
      const matched = REFERENCE_CITIES.find((c) => c.id === savedId);
      if (matched) return matched;
    }
  } catch {
    // localStorage indisponível em ambientes restritos
  }

  return (
    REFERENCE_CITIES.find(
      (c) =>
        c.name.toLowerCase() === BRAND_CONFIG.defaultCity.toLowerCase() &&
        c.stateUf.toLowerCase() === BRAND_CONFIG.defaultState.toLowerCase(),
    ) ?? REFERENCE_CITIES[0]
  );
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [selectedCityId, setSelectedCityIdState] = useState<string>(() => findInitialCity().id);
  const [selectedNeighborhoodId, setSelectedNeighborhoodIdState] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY_NEIGHBORHOOD);
    } catch {
      return null;
    }
  });

  const selectedCity = useMemo(
    () => REFERENCE_CITIES.find((c) => c.id === selectedCityId) ?? REFERENCE_CITIES[0],
    [selectedCityId],
  );

  const neighborhoodsForCity = useMemo(
    () => REFERENCE_NEIGHBORHOODS.filter((n) => n.cityId === selectedCity.id && n.isActive),
    [selectedCity.id],
  );

  const selectedNeighborhood = useMemo(
    () => neighborhoodsForCity.find((n) => n.id === selectedNeighborhoodId) ?? null,
    [neighborhoodsForCity, selectedNeighborhoodId],
  );

  function setSelectedCityId(cityId: string) {
    setSelectedCityIdState(cityId);
    setSelectedNeighborhoodIdState(null);
    try {
      window.localStorage.setItem(STORAGE_KEY_CITY, cityId);
      window.localStorage.removeItem(STORAGE_KEY_NEIGHBORHOOD);
    } catch {
      // ignora erro de armazenamento
    }
  }

  function setSelectedNeighborhoodId(neighborhoodId: string | null) {
    setSelectedNeighborhoodIdState(neighborhoodId);
    try {
      if (neighborhoodId) {
        window.localStorage.setItem(STORAGE_KEY_NEIGHBORHOOD, neighborhoodId);
      } else {
        window.localStorage.removeItem(STORAGE_KEY_NEIGHBORHOOD);
      }
    } catch {
      // ignora erro de armazenamento
    }
  }

  const value: LocationContextValue = {
    cities: REFERENCE_CITIES,
    selectedCity,
    neighborhoodsForCity,
    selectedNeighborhood,
    setSelectedCityId,
    setSelectedNeighborhoodId,
  };

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationContext(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationContext deve ser utilizado dentro de LocationProvider.');
  }
  return ctx;
}
