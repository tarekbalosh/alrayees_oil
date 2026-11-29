'use client';

export default function FormField({ id, label, required = false, hint, error, className = '', children }) {
  return (
    <div className={`adm-field ${className}`.trim()}>
      {label ? (
        <label htmlFor={id}>
          {label}
          {required ? <span className="adm-req" aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      {children}
      {hint && !error ? <p id={id ? `${id}-hint` : undefined} className="adm-hint">{hint}</p> : null}
      {error ? <p id={id ? `${id}-err` : undefined} className="adm-err" role="alert">{error}</p> : null}
    </div>
  );
}
