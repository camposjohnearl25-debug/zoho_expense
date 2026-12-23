import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ExpenseSortField = 'Created Time' | 'Date' | 'Category' | 'Merchant' | 'Amount' | 'Report Name' | 'Status';
export type SortDirection = 'asc' | 'desc';

interface ExpenseSortState {
  field: ExpenseSortField;
  direction: SortDirection;
  setSort: (field: ExpenseSortField) => void;
}

export const useExpenseSortStore = create<ExpenseSortState>()(
  persist(
    (set, get) => ({
      field: 'Created Time',
      direction: 'desc',
      setSort: (field) => set((state) => ({
        field,
        direction: field === state.field
          ? state.direction === 'asc' ? 'desc' : 'asc'
          : 'asc',
      })),
    }),
    { name: 'rare-expense-sort-v1' }
  )
);
