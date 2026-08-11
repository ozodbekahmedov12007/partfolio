import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { adminTableCard, adminTableHeaderCell } from '../../lib/styles';

export type Column = { label: string; align?: 'left' | 'right' };

type Props<T> = {
  columns: Column[];
  rows: T[];
  renderRow: (row: T) => React.ReactNode;
  empty: { icon: LucideIcon; title: string; description: string };
};

/** Admin list table with a shared header, row striping and empty state. */
export default function AdminTable<T>({ columns, rows, renderRow, empty }: Props<T>) {
  const EmptyIcon = empty.icon;
  return (
    <div className={adminTableCard}>
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            {columns.map(column => (
              <th
                key={column.label}
                className={column.align === 'right' ? `${adminTableHeaderCell} text-right` : adminTableHeaderCell}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {rows.map(renderRow)}
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-6 py-12 text-center">
                <div className="flex flex-col items-center justify-center text-gray-400">
                  <EmptyIcon size={48} className="mb-4 opacity-50" />
                  <p className="text-lg font-medium text-gray-900 mb-1">{empty.title}</p>
                  <p className="text-sm">{empty.description}</p>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
