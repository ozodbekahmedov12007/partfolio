import React from 'react';

export default function AdminPageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center">
      <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
      {children}
    </div>
  );
}
