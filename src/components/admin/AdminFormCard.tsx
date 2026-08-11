import React from 'react';
import { adminCancelButton, adminCard, adminSubmitButton } from '../../lib/styles';

type Props = {
  title: string;
  subtitle: string;
  submitLabel: string;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  formClassName?: string;
  actionsClassName?: string;
  children: React.ReactNode;
};

/** Card wrapper used by every admin create/edit form: heading, body and cancel/submit actions. */
export default function AdminFormCard({
  title,
  subtitle,
  submitLabel,
  onSubmit,
  onCancel,
  formClassName = 'space-y-6',
  actionsClassName = 'flex gap-3 pt-4 border-t border-gray-100',
  children,
}: Props) {
  return (
    <div className={adminCard}>
      <div className="mb-6 pb-4 border-b border-gray-100">
        <h3 className="text-xl font-bold text-gray-900">{title}</h3>
        <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
      </div>
      <form onSubmit={onSubmit} className={formClassName}>
        {children}
        <div className={actionsClassName}>
          <button type="button" onClick={onCancel} className={adminCancelButton}>
            Cancel
          </button>
          <button type="submit" className={adminSubmitButton}>
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
