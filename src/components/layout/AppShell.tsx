import { Outlet } from 'react-router-dom';
import { BRAND_CONFIG } from '@/config/brand';
import { Header } from './Header';
import { MobileBottomNav } from './MobileBottomNav';
import styles from './AppShell.module.css';

export function AppShell() {
  return (
    <div className={styles.shell}>
      <Header />
      <main className={styles.main}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <div className={`container ${styles.footerInner}`}>
          <span>
            <strong>{BRAND_CONFIG.name}</strong> — {BRAND_CONFIG.tagline}
          </span>
          <span className={styles.footerMeta}>Profissionais locais · Serviços reais</span>
        </div>
      </footer>
      <MobileBottomNav />
    </div>
  );
}
