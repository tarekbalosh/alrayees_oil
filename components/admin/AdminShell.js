'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  IconOverview,
  IconProducts,
  IconInventory,
  IconOrders,
  IconPayments,
  IconSettings,
  IconExternal,
  IconSignOut,
  IconMenu,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
} from './ui/AdminIcons';

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: IconOverview, exact: true },
  { href: '/admin/products', label: 'Products', icon: IconProducts },
  { href: '/admin/inventory', label: 'Inventory', icon: IconInventory },
  { href: '/admin/orders', label: 'Orders', icon: IconOrders },
  { href: '/admin/payments', label: 'Payments', icon: IconPayments },
  { href: '/admin/settings', label: 'Settings', icon: IconSettings },
];

export default function AdminShell({
  title,
  subtitle,
  topbarActions,
  badges = {},
  children,
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tabletExpanded, setTabletExpanded] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const handleSignOut = async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST', headers: { 'x-admin-csrf': '1' } });
    } catch {}
    window.location.href = '/admin/login';
  };

  const isActive = (item) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname?.startsWith(`${item.href}/`);
  };

  return (
    <div className={`adm-shell${tabletExpanded ? ' is-tablet-expanded' : ''}`}>
      {mobileOpen ? (
        <div
          className="adm-scrim"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={`adm-sidebar${mobileOpen ? ' is-open' : ''}`}
        aria-label="Admin navigation"
      >
        <div className="adm-brand">
          <img
            src="/assets/images/al_rayees_sdn_bhd_logo.png"
            alt="Al Rayees SDN BHD"
            className="adm-brand-logo"
          />
          <div className="adm-brand-text">
            <strong>Al Rayees</strong>
            <small>Admin Console</small>
          </div>
          <button
            type="button"
            className="adm-tablet-toggle"
            aria-label={tabletExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            title={tabletExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            onClick={() => setTabletExpanded((v) => !v)}
          >
            {tabletExpanded ? <IconChevronLeft size={16} /> : <IconChevronRight size={16} />}
          </button>
          <button
            type="button"
            className="adm-mobile-close"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          >
            <IconClose size={18} />
          </button>
        </div>

        <nav className="adm-nav" aria-label="Primary admin sections">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            const badgeCount = badges[item.href] || 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`adm-nav-btn${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                title={item.label}
              >
                <span className="adm-nav-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span className="adm-nav-label">{item.label}</span>
                {badgeCount > 0 ? (
                  <span
                    className={`adm-nav-badge${item.href === '/admin/inventory' ? ' adm-nav-badge--warn' : ''}`}
                  >
                    {badgeCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="adm-sidebar-foot">
          <Link href="/products" className="adm-side-link" title="Open Storefront">
            <span className="adm-side-link-inner">
              <IconExternal size={16} />
              <span className="adm-nav-label">Open Storefront</span>
            </span>
          </Link>
          <button
            type="button"
            className="adm-side-link adm-side-link--signout"
            title="Sign Out"
            onClick={handleSignOut}
          >
            <span className="adm-side-link-inner">
              <IconSignOut size={16} />
              <span className="adm-nav-label">Sign Out</span>
            </span>
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-btn"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((o) => !o)}
            >
              <IconMenu size={19} />
            </button>
            <div className="adm-topbar-heading">
              <h1>{title}</h1>
              {subtitle ? <p>{subtitle}</p> : null}
            </div>
          </div>
          {topbarActions ? <div className="adm-topbar-actions">{topbarActions}</div> : null}
        </header>

        <main className="adm-content" id="admin-main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
