import {
  Building2,
  Droplets,
  Hammer,
  Laptop,
  Paintbrush,
  Settings2,
  Sparkles,
  Trees,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Wrench,
  Laptop,
  Sparkles,
  Trees,
  Building2,
  Settings2,
};

interface CategoryIconProps {
  name: string;
  size?: number;
  className?: string;
}

export function CategoryIcon({ name, size = 20, className }: CategoryIconProps) {
  const Icon = ICON_MAP[name] ?? Wrench;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
