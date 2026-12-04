import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Briefcase, ChevronDown, MapPin, Search, ShieldCheck, User } from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brand';
import { useAuthContext } from '@/contexts/AuthContext';
import { useLocationContext } from '@/contexts/LocationContext';
import { LocationModal } from './LocationModal';
import styles from './Header.module.css';

export function Header() {
  const { selectedCity, selectedNeighborhood } = useLocationContext();
  const { isAuthenticated, profile } = useAuthContext();
  const [locationOpen, setLocationOpen] = useState(false);

  const locationText = selectedNeighborhood
    ? `${selectedNeighborhood.name} · ${selectedCity.name}`
    : `${selectedCity.name}, ${selectedCity.stateUf}`;

  const firstName = profile?.fullName.split(' ')[0] || 'Minha conta';

  return (
    <>
      <header className={styles.header}>
        <div className={`container ${styles.inner}`}>
          <Link to="/" className={styles.brand} aria-label={`${BRAND_CONFIG.name} — Página inicial`}>
            <img
              src="/icons/brand-mark.svg"
              alt=""
              width={32}
              height={32}
              className={styles.logo}
            />
            <span className={styles.brandName}>{BRAND_CONFIG.name}</span>
          </Link>

          <button
            type="button"
            className={styles.locationPill}
            onClick={() => setLocationOpen(true)}
            aria-label={`Alterar localização atual: ${locationText}`}
          >
            <MapPin size={15} className={styles.locationIcon} aria-hidden="true" />
            <span className={styles.locationText}>{locationText}</span>
            <ChevronDown size={14} aria-hidden="true" />
          </button>

          <nav className={styles.desktopNav} aria-label="Navegação principal">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}
            >
              Início
            </NavLink>
            <NavLink
              to="/buscar"
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}
            >
              <Search size={16} aria-hidden="true" />
              <span>Buscar serviços</span>
            </NavLink>
            {(!isAuthenticated || profile?.role === 'professional') && (
              <NavLink
                to="/profissional/painel"
                className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}
              >
                <Briefcase size={16} aria-hidden="true" />
                <span>{profile?.role === 'professional' ? 'Painel profissional' : 'Sou profissional'}</span>
              </NavLink>
            )}
            {profile?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                <span>Admin</span>
              </NavLink>
            )}
            <NavLink
              to="/entrar"
              className={({ isActive }) => `${styles.accountBtn} ${isActive ? styles.accountActive : ''}`}
            >
              <User size={16} aria-hidden="true" />
              <span>{isAuthenticated ? firstName : 'Entrar'}</span>
            </NavLink>
          </nav>
        </div>
      </header>

      <LocationModal isOpen={locationOpen} onClose={() => setLocationOpen(false)} />
    </>
  );
}
