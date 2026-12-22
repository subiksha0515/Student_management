import type { ReactNode } from 'react';

export type SortDirection = 'asc' | 'desc';

export interface TableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  className?: string;
  sortValue?: (row: T) => string | number;
  cell: (row: T) => ReactNode;
}
