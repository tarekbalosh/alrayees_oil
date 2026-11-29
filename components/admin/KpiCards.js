'use client';

import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../../lib/store';

function useCountUp(target, duration = 650) {
  const safeTarget = Number.isFinite(Number(target)) ? Number(target) : 0;
  const [value, setValue] = useState(safeTarget);
  const prevRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || duration <= 0) {
      prevRef.current = safeTarget;
      setValue(safeTarget);
      return;
    }

    const from = prevRef.current;
    const diff = safeTarget - from;
    if (diff === 0) {
      setValue(safeTarget);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      setValue(from + diff * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = safeTarget;
        setValue(safeTarget);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [safeTarget, duration]);

  return value;
}

function RevenueIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Revenue icon">
      <line x1="12" y1="2" x2="12" y2="22" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

function OrdersIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Orders icon">
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M8 7h8" />
      <path d="M8 11h8" />
      <path d="M8 15h5" />
    </svg>
  );
}

function ProductsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Products icon">
      <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
      <path d="M12 22V12" />
      <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7" />
      <path d="m7.5 4.27 9 5.15" />
    </svg>
  );
}

function AlertIcon({ healthy }) {
  if (healthy) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Healthy stock icon">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Stock alert icon">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

export function KpiCardsSkeleton() {
  return (
    <section className="adm-kpis" aria-label="Loading key metrics" aria-busy="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`adm-kpi adm-kpi--skeleton${i === 0 ? ' adm-kpi--hero' : ''}`}>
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

export default function KpiCards({
  analytics,
  categoryCount,
  loading = false,
  onOpenOrders,
  onOpenProducts,
  onOpenStockAlerts,
}) {
  const animRevenue = useCountUp(loading ? 0 : analytics.totalRevenue);
  const animOrders = useCountUp(loading ? 0 : analytics.totalOrders);
  const animActive = useCountUp(loading ? 0 : analytics.activeProducts);

  const outCount = analytics.outOfStockProducts.length;
  const lowCount = analytics.lowStockProducts.length;
  const alertCount = outCount + lowCount;
  const animAlerts = useCountUp(loading ? 0 : alertCount);

  if (loading) return <KpiCardsSkeleton />;

  const activePct = analytics.totalProducts > 0
    ? Math.round((analytics.activeProducts / analytics.totalProducts) * 100)
    : 0;

  const alertTone = outCount > 0 ? 'danger' : lowCount > 0 ? 'warn' : 'healthy';

  return (
    <section className="adm-kpis" aria-label="Key metrics">
      {/* 1. Total Revenue — Featured Hero Card */}
      <button type="button" className="adm-kpi adm-kpi--hero adm-kpi--clickable" onClick={onOpenOrders}>
        <div className="adm-kpi-head">
          <span className="adm-kpi-label">Total Revenue</span>
          <span className="adm-kpi-icon adm-kpi-icon--hero"><RevenueIcon /></span>
        </div>
        <div className="adm-kpi-val">{formatMoney(animRevenue)}</div>
        <div className="adm-kpi-foot">
          <span className="adm-kpi-sub">
            {analytics.totalOrders > 0
              ? `Avg order: ${formatMoney(analytics.avgOrderValue)}`
              : 'No completed orders yet'}
          </span>
        </div>
      </button>

      {/* 2. Total Orders */}
      <button type="button" className="adm-kpi adm-kpi--orders adm-kpi--clickable" onClick={onOpenOrders}>
        <div className="adm-kpi-head">
          <span className="adm-kpi-label">Total Orders</span>
          <span className="adm-kpi-icon adm-kpi-icon--amber"><OrdersIcon /></span>
        </div>
        <div className="adm-kpi-val">{Math.round(animOrders).toLocaleString('en-US')}</div>
        <div className="adm-kpi-foot">
          {analytics.pendingOrders > 0 ? (
            <span className="adm-kpi-badge adm-kpi-badge--amber">
              {analytics.pendingOrders} pending review
            </span>
          ) : (
            <span className="adm-kpi-sub">
              {analytics.totalOrders > 0 ? 'All orders reviewed' : 'No orders yet'}
            </span>
          )}
        </div>
      </button>

      {/* 3. Active Products */}
      <button type="button" className="adm-kpi adm-kpi--products adm-kpi--clickable" onClick={onOpenProducts}>
        <div className="adm-kpi-head">
          <span className="adm-kpi-label">Active Products</span>
          <span className="adm-kpi-icon adm-kpi-icon--green"><ProductsIcon /></span>
        </div>
        <div className="adm-kpi-val">
          <span>{Math.round(animActive)}</span>
          <span className="adm-kpi-denom"> / {analytics.totalProducts}</span>
        </div>
        <div className="adm-kpi-progress" role="progressbar" aria-valuenow={activePct} aria-valuemin={0} aria-valuemax={100} aria-label="Active products percentage">
          <div className="adm-kpi-progress-fill" style={{ width: `${activePct}%` }} />
        </div>
        <div className="adm-kpi-foot">
          <span className="adm-kpi-sub">{activePct}% active · {categoryCount} export categories</span>
        </div>
      </button>

      {/* 4. Stock Alerts — Dynamic status */}
      <button
        type="button"
        className={`adm-kpi adm-kpi--alerts adm-kpi--alerts-${alertTone} adm-kpi--clickable`}
        onClick={onOpenStockAlerts}
      >
        <div className="adm-kpi-head">
          <span className="adm-kpi-label">
            {alertCount > 0 ? <span className={`adm-pulse-dot adm-pulse-dot--${alertTone}`} aria-hidden="true" /> : null}
            <span>Stock Alerts</span>
          </span>
          <span className={`adm-kpi-icon adm-kpi-icon--${alertTone}`}>
            <AlertIcon healthy={alertCount === 0} />
          </span>
        </div>
        <div className="adm-kpi-val">{Math.round(animAlerts)}</div>
        <div className="adm-kpi-foot">
          {alertCount === 0 ? (
            <span className="adm-kpi-badge adm-kpi-badge--green">All stock healthy</span>
          ) : (
            <span className={`adm-kpi-badge adm-kpi-badge--${alertTone}`}>
              {outCount} out · {lowCount} low
            </span>
          )}
        </div>
      </button>
    </section>
  );
}
