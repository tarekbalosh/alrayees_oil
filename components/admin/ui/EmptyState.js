'use client';

export default function EmptyState({ icon, title, description, action }) {
  return (
    <div className="adm-empty" role="status">
      {icon ? <div className="adm-empty-icon" aria-hidden="true">{icon}</div> : null}
      {title ? <h3 className="adm-empty-title">{title}</h3> : null}
      {description ? <p className="adm-empty-desc">{description}</p> : null}
      {action ? <div className="adm-empty-action">{action}</div> : null}
    </div>
  );
}
