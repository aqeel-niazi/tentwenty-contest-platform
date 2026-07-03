import type { ReactNode } from 'react';

type BadgeVariant = 'vip' | 'normal' | 'open' | 'ended' | 'upcoming' | 'role';

interface BadgeProps {
  variant: BadgeVariant;
  children: ReactNode;
}

export default function Badge({ variant, children }: BadgeProps) {
  return <span className={`badge badge--${variant}`}>{children}</span>;
}
