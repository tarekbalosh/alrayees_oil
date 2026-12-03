'use client';

import { useEffect, useRef } from 'react';
import { IconClose } from './AdminIcons';
import { useAdminI18n } from '../AdminI18nProvider';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const { L } = useAdminI18n();
  const resolvedConfirm = confirmLabel || L('Confirm', 'تأكيد');
  const resolvedCancel = cancelLabel || L('Cancel', 'إلغاء');
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onCancel?.();
    };
    window.addEventListener('keydown', onKey);
    cancelRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="adm-backdrop"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="adm-confirm-title"
      aria-describedby="adm-confirm-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel?.();
      }}
    >
      <div className="adm-modal adm-modal--sm">
        <div className="adm-modal-head">
          <h2 id="adm-confirm-title">{title}</h2>
          <button type="button" className="adm-close" aria-label={L('Close', 'إغلاق')} disabled={busy} onClick={onCancel}>
            <IconClose size={18} />
          </button>
        </div>
        <p id="adm-confirm-desc" className="adm-confirm-msg">{message}</p>
        <div className="adm-modal-foot">
          <button ref={cancelRef} type="button" className="adm-btn" disabled={busy} onClick={onCancel}>
            {resolvedCancel}
          </button>
          <button
            type="button"
            className={`adm-btn ${tone === 'danger' ? 'adm-btn--danger-solid' : 'adm-btn--primary'}`}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? L('Working…', 'جاري التنفيذ…') : resolvedConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}
