import type { ReactNode } from 'react';

type AlertVariant = 'error' | 'success' | 'info' | 'warning';

interface AlertProps {
  variant: AlertVariant;
  children: ReactNode;
  className?: string;
}

const titles: Record<AlertVariant, string> = {
  error: 'Something went wrong',
  success: 'Done',
  info: 'Heads up',
  warning: 'Notice',
};

export default function Alert({ variant, children, className }: AlertProps) {
  return (
    <div className={['alert', `alert--${variant}`, className].filter(Boolean).join(' ')} role="alert">
      <strong>{titles[variant]}</strong>
      <span>{children}</span>
    </div>
  );
}
