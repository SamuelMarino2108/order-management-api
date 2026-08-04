import React from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

interface SortableThProps {
  field: string;
  currentSortField: string;
  currentSortDirection: 'asc' | 'desc';
  onSort: (field: string) => void;
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  align?: 'left' | 'center' | 'right';
}

export const SortableTh: React.FC<SortableThProps> = ({
  field,
  currentSortField,
  currentSortDirection,
  onSort,
  children,
  style,
  className = '',
  align = 'left',
}) => {
  const isActive = currentSortField === field;

  return (
    <th
      style={{
        cursor: 'pointer',
        userSelect: 'none',
        textAlign: align,
        ...style,
      }}
      className={`sortable-th ${className}`}
      onClick={() => onSort(field)}
      title={`Ordenar por ${typeof children === 'string' ? children : field}`}
    >
      <div
        className="flex-items-center gap-1"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start',
          width: '100%',
        }}
      >
        <span>{children}</span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            color: isActive ? 'var(--primary-600)' : 'var(--text-muted)',
            opacity: isActive ? 1 : 0.45,
            marginLeft: '4px',
            transition: 'opacity 0.2s, color 0.2s',
          }}
        >
          {isActive ? (
            currentSortDirection === 'asc' ? (
              <ArrowUp size={13} strokeWidth={2.5} />
            ) : (
              <ArrowDown size={13} strokeWidth={2.5} />
            )
          ) : (
            <ArrowUpDown size={13} />
          )}
        </span>
      </div>
    </th>
  );
};
