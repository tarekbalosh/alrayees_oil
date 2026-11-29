'use client';

export default function StatCard({
  label,
  value,
  sub,
  period,
  icon,
  tone = 'default',
  hero = false,
  onClick,
  badge,
  progress,
  tooltip,
}) {
  const Tag = onClick ? 'button' : 'div';
  const classes = [
    'adm-kpi',
    hero ? 'adm-kpi--hero' : '',
    tone !== 'default' ? `adm-kpi--${tone}` : '',
    onClick ? 'adm-kpi--clickable' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={classes}
      onClick={onClick}
      title={tooltip}
    >
      <div className="adm-kpi-head">
        <div className="adm-kpi-label-wrap">
          <span className="adm-kpi-label">{label}</span>
          {period ? <span className="adm-kpi-period">{period}</span> : null}
        </div>
        {icon ? <span className={`adm-kpi-icon adm-kpi-icon--${hero ? 'hero' : tone}`}>{icon}</span> : null}
      </div>

      <div className="adm-kpi-val">{value}</div>

      {typeof progress === 'number' ? (
        <div
          className="adm-kpi-progress"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
        >
          <div className="adm-kpi-progress-fill" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </div>
      ) : null}

      <div className="adm-kpi-foot">
        {badge ? badge : null}
        {sub ? <span className="adm-kpi-sub">{sub}</span> : null}
      </div>
    </Tag>
  );
}

export function StatCardsSkeleton({ count = 4, heroFirst = true }) {
  return (
    <section className="adm-kpis" aria-label="Loading metrics" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`adm-kpi adm-kpi--skeleton${heroFirst && i === 0 ? ' adm-kpi--hero' : ''}`}>
          <div className="adm-kpi-head">
            <span className="adm-skel adm-skel--label" />
            <span className="adm-skel adm-skel--icon" />
          </div>
          <span className="adm-skel adm-skel--val" />
          <span className="adm-skel adm-skel--sub" />
        </div>
      ))}
    </section>
  );
}
