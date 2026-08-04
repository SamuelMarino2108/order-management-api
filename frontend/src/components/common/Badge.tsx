import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  withDot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  withDot = false,
}) => {
  return (
    <span className={`badge badge-${variant}`}>
      {withDot && <span className="status-dot" />}
      {children}
    </span>
  );
};
