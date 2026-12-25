import React from 'react';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}) => (
  <div className="space-y-1.5">
    <label
      htmlFor={htmlFor}
      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
    >
      {label}
      {required && <span className="text-rose-500 ml-0.5">*</span>}
    </label>
    {children}
    {error ? (
      <p className="text-xs font-medium text-rose-500">{error}</p>
    ) : hint ? (
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>
    ) : null}
  </div>
);

export const inputClassName =
  'w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-navy-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-purple focus:outline-none focus:ring-2 focus:ring-brand-purple/20 transition-all';
