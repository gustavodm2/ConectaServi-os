import { NavLink } from 'react-router-dom';
import { Briefcase, ClipboardList, Home, Search, User } from 'lucide-react';
import { useAuthContext } from '@/contexts/AuthContext';
import styles from './MobileBottomNav.module.css';

export function MobileBottomNav() {
  const { isAuthenticated } = useAuthContext();

  const items = [
    { to: '/', label: 'Início', icon: Home, end: true },
    { to: '/buscar', label: 'Buscar', icon: Search, end: false },
    { to: '/cliente/solicitacoes', label: 'Pedidos', icon: ClipboardList, end: false },
    { to: '/profissional/painel', label: 'Profissional', icon: Briefcase, end: false },
    { to: '/entrar', label: isAuthenticated ? 'Conta' : 'Entrar', icon: User, end: false },
  ] as const;

  return (
    <nav className={styles.nav} aria-label="Navegação mobile">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
        >
          <Icon size={20} aria-hidden="true" />
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
