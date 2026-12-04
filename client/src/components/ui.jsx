/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/components/ui.jsx
 * Small reusable building blocks so every page looks and behaves the same (#9).
 */

const buttonStyles = {
  primary: 'bg-slate-800 text-white hover:bg-slate-700',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-500',
};

export function Button({ variant = 'primary', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`rounded-md px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  );
}

const fieldClasses =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-300';

  
export function Input({ label, id, className = '', ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <input id={id} className={fieldClasses} {...props} />
    </div>
  );
}

// options: [{ value: 'dog', label: 'Dog' }, ...]
export function Select({ label, id, options, className = '', ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <select id={id} className={fieldClasses} {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

export function Textarea({ label, id, className = '', ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <textarea id={id} rows={4} className={fieldClasses} {...props} />
    </div>
  );
}

const alertStyles = {
  error: 'border-red-200 bg-red-50 text-red-800',
  success: 'border-green-200 bg-green-50 text-green-800',
  info: 'border-blue-200 bg-blue-50 text-blue-800',
};

// Renders nothing when there's no message, so pages can always write <Alert>{error}</Alert>
export function Alert({ type = 'error', children }) {
  if (!children) return null;
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`rounded-md border px-4 py-3 text-sm ${alertStyles[type]}`}>
      {children}
    </div>
  );
}

export function Card({ title, children, className = '' }) {
  return (
    <section className={`rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:p-6 ${className}`}>
      {title && <h2 className="mb-4 text-lg font-semibold text-slate-800">{title}</h2>}
      {children}
    </section>
  );
}

// Page title with optional buttons on the right
export function PageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
      <h1 className="text-2xl font-bold text-slate-800 md:text-3xl">{title}</h1>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

// Narrow centered card for the login and register forms
export function AuthCard({ title, subtitle, children }) {
  return (
    <div className="mx-auto w-full max-w-md py-4">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">{children}</div>
    </div>
  );
}