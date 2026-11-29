'use client';

export default function PageHeader({ title, subtitle, badges, actions }) {
  return (
    <div className="adm-page-head">
      <div className="adm-page-head-main">
        <div className="adm-page-title-row">
          <h2>{title}</h2>
          {badges ? <div className="adm-page-badges">{badges}</div> : null}
        </div>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actions ? <div className="adm-page-actions">{actions}</div> : null}
    </div>
  );
}
