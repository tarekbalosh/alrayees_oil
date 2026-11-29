'use client';

const TONE_MAP = {
  green: 'adm-pill--green',
  paid: 'adm-pill--green',
  success: 'adm-pill--green',
  amber: 'adm-pill--amber',
  pending: 'adm-pill--amber',
  warn: 'adm-pill--amber',
  red: 'adm-pill--red',
  failed: 'adm-pill--red',
  danger: 'adm-pill--red',
  gray: 'adm-pill--gray',
  cancelled: 'adm-pill--gray',
  purple: 'adm-pill--purple',
  refunded: 'adm-pill--purple',
  blue: 'adm-pill--blue',
  teal: 'adm-pill--teal',
  gold: 'adm-pill--gold',
};

export default function StatusBadge({ label, tone = 'gray', dot = false, title }) {
  const cls = TONE_MAP[String(tone || 'gray').toLowerCase()] || 'adm-pill--gray';
  return (
    <span className={`adm-pill ${cls}`} title={title}>
      {dot ? <span className="adm-pill-dot" aria-hidden="true" /> : null}
      <span>{label}</span>
    </span>
  );
}
