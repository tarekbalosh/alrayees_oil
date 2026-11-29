'use client';

import { useState } from 'react';
import { ORDER_STATUSES } from '../../lib/admin';
import { formatMoney, describeLine } from '../../lib/store';

export default function OrderDrawer({ order, onUpdate, onClose }) {
  const [status, setStatus] = useState(order.status || 'pending');
  const [note, setNote] = useState(order.adminNote || '');

  const save = () => {
    onUpdate(order.id, { status, adminNote: note.trim() });
  };

  const c = order.customer || {};

  return (
    <div className="adm-backdrop adm-backdrop--drawer" role="dialog" aria-modal="true" aria-label={`Order ${order.id}`}>
      <div className="adm-drawer">
        <div className="adm-modal-head" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="adm-mono">{order.id}</h2>
            <span className="adm-muted">{new Date(order.createdAt).toLocaleString('en-GB')}</span>
          </div>
          <button type="button" className="adm-close" aria-label="Close" onClick={onClose}>×</button>
        </div>

        <div className="adm-order-box">
          <h3>Order Status</h3>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <select className="adm-select" style={{ flex: 1 }} value={status} onChange={(e) => setStatus(e.target.value)}>
              {ORDER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button type="button" className="adm-btn adm-btn--primary" onClick={save}>Update</button>
          </div>
        </div>

        <div className="adm-order-box">
          <h3>Customer &amp; Destination</h3>
          <div><strong>{c.fullName}</strong>{c.company ? ` — ${c.company}` : ''}</div>
          <div>{c.email} · {c.phone}</div>
          <div style={{ marginTop: '0.35rem' }}>
            {c.address}, {c.city}{c.postalCode ? `, ${c.postalCode}` : ''}
          </div>
          <div><strong>Destination: {order.country?.name || '—'}</strong></div>
          {c.notes ? <div style={{ marginTop: '0.4rem', color: '#475569' }}><em>Customer note:</em> {c.notes}</div> : null}
        </div>

        <div className="adm-order-box">
          <h3>Line Items ({(order.items || []).length})</h3>
          <ul className="adm-order-lines">
            {(order.items || []).map((it, idx) => {
              const d = describeLine(it, order.unit || 'MT');
              return (
                <li key={`${it.slug}-${it.size || ''}-${idx}`}>
                  <div>
                    <strong>{it.name}</strong>
                    <span className="adm-muted" style={{ color: '#0a2419', fontWeight: 600 }}>{d.qtyHeadline}</span>
                    <span className="adm-muted">{d.unitPriceText}</span>
                  </div>
                  <strong>{formatMoney(it.lineTotal)}</strong>
                </li>
              );
            })}
          </ul>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', fontSize: '1rem' }}>
            <strong>Order Total</strong>
            <strong>{formatMoney(order.totals?.total || 0)}</strong>
          </div>
        </div>

        <div className="adm-field">
          <label htmlFor="adm-order-note">Internal Admin Notes</label>
          <textarea
            id="adm-order-note"
            rows="3"
            className="adm-textarea"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Shipping vessel, proforma invoice number, internal remarks…"
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.4rem' }}>
            <button type="button" className="adm-btn adm-btn--primary adm-btn--sm" onClick={save}>Save Status &amp; Note</button>
          </div>
        </div>
      </div>
    </div>
  );
}
