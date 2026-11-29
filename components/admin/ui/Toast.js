'use client';

export default function Toast({ message, tone = 'info', onDismiss }) {
  if (!message) return null;
  return (
    <div
      className={`adm-toast adm-toast--${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <span>{message}</span>
      {onDismiss ? (
        <button type="button" className="adm-toast-close" aria-label="Dismiss notification" onClick={onDismiss}>
          ×
        </button>
      ) : null}
    </div>
  );
}
