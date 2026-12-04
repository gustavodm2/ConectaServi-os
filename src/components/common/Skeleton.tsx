import styles from './Skeleton.module.css';

interface SkeletonProps {
  width?: string;
  height?: string;
  radius?: 'sm' | 'md' | 'lg' | 'full';
}

export function Skeleton({ width = '100%', height = '16px', radius = 'md' }: SkeletonProps) {
  return (
    <span
      className={`${styles.skeleton} ${styles[`radius-${radius}`]}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
