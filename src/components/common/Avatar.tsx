import styles from './Avatar.module.css';

interface AvatarProps {
  src: string | null | undefined;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ src, name, size = 'md' }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${styles.avatar} ${styles[size]}`}
        loading="lazy"
      />
    );
  }

  return (
    <span className={`${styles.avatar} ${styles.fallback} ${styles[size]}`} aria-label={name}>
      {getInitials(name)}
    </span>
  );
}
