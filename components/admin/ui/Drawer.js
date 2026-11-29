'use client';

import { useEffect, useRef } from 'react';
import { IconClose } from './AdminIcons';

export default function Drawer({ open, title, subtitle, onClose, headerExtra, children }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    closeBtnRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="adm-backdrop adm-backdrop--drawer"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Details drawer'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="adm-drawer">
        <div className="adm-modal-head adm-drawer-head">
          <div className="adm-drawer-title-wrap">
            <h2>{title}</h2>
            {subtitle ? <span className="adm-muted">{subtitle}</span> : null}
          </div>
          <div className="adm-drawer-head-right">
            {headerExtra}
            <button
              ref={closeBtnRef}
              type="button"
              className="adm-close"
              aria-label="Close panel"
              onClick={onClose}
            >
              <IconClose size={18} />
            </button>
          </div>
        </div>
        <div className="adm-drawer-body">{children}</div>
      </div>
    </div>
  );
}
