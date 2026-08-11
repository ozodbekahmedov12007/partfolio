import React from 'react';
import { adminInput, adminLabel, adminTextarea } from '../../lib/styles';

type BaseProps = {
  label: string;
  hint?: string;
  className?: string;
};

export function AdminField({ label, hint, className, children }: BaseProps & { children: React.ReactNode }) {
  return (
    <div className={className}>
      <label className={adminLabel}>{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}

type InputProps = BaseProps &
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'> & { inputClassName?: string };

export function AdminInputField({ label, hint, className, inputClassName, ...inputProps }: InputProps) {
  return (
    <AdminField label={label} hint={hint} className={className}>
      <input {...inputProps} className={inputClassName ?? adminInput} />
    </AdminField>
  );
}

type TextareaProps = BaseProps &
  Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> & { textareaClassName?: string };

export function AdminTextareaField({ label, hint, className, textareaClassName, ...textareaProps }: TextareaProps) {
  return (
    <AdminField label={label} hint={hint} className={className}>
      <textarea {...textareaProps} className={textareaClassName ?? adminTextarea} />
    </AdminField>
  );
}
