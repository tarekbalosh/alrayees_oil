'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAdminI18n } from './AdminI18nProvider';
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
  IconGlobe,
} from './ui/AdminIcons';

const NAV_ITEMS = [
  { href: '/admin', labelEn: 'Overview', labelAr: 'نظرة عامة', icon: IconOverview, exact: true },
  { href: '/admin/products', labelEn: 'Products', labelAr: 'المنتجات', icon: IconProducts },
  { href: '/admin/inventory', labelEn: 'Inventory', labelAr: 'المخزون', icon: IconInventory },
  { href: '/admin/orders', labelEn: 'Orders', labelAr: 'الطلبات', icon: IconOrders },
  { href: '/admin/payments', labelEn: 'Payments', labelAr: 'المدفوعات', icon: IconPayments },
  { href: '/admin/settings', labelEn: 'Settings', labelAr: 'الإعدادات', icon: IconSettings },
];

export default function AdminShell({
  title,
  subtitle,
  topbarActions,
  badges = {},
  children,
}) {
  const pathname = usePathname();
  const { lang, isRtl, toggleLang, L } = useAdminI18n();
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
        aria-label={L('Admin navigation', 'التنقل في لوحة الإدارة')}
      >
        <div className="adm-brand">
          <img
            src="/assets/images/al_rayees_sdn_bhd_logo.png"
            alt="Al Rayees SDN BHD"
            className="adm-brand-logo"
          />
          <div className="adm-brand-text">
            <strong>{L('Al Rayees', 'الريس')}</strong>
            <small>{L('Admin Console', 'لوحة الإدارة')}</small>
          </div>
          <button
            type="button"
            className="adm-tablet-toggle"
            aria-label={tabletExpanded ? L('Collapse sidebar', 'طي القائمة') : L('Expand sidebar', 'توسيع القائمة')}
            title={tabletExpanded ? L('Collapse sidebar', 'طي القائمة') : L('Expand sidebar', 'توسيع القائمة')}
            onClick={() => setTabletExpanded((v) => !v)}
          >
            {tabletExpanded
              ? (isRtl ? <IconChevronRight size={16} /> : <IconChevronLeft size={16} />)
              : (isRtl ? <IconChevronLeft size={16} /> : <IconChevronRight size={16} />)}
          </button>
          <button
            type="button"
            className="adm-mobile-close"
            aria-label={L('Close navigation menu', 'إغلاق القائمة')}
            onClick={() => setMobileOpen(false)}
          >
            <IconClose size={18} />
          </button>
        </div>

        <nav className="adm-nav" aria-label={L('Primary admin sections', 'الأقسام الرئيسية')}>
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            const badgeCount = badges[item.href] || 0;
            const label = lang === 'ar' ? item.labelAr : item.labelEn;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`adm-nav-btn${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                title={label}
              >
                <span className="adm-nav-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span className="adm-nav-label">{label}</span>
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
          <Link
            href={lang === 'ar' ? '/ar/products' : '/en/products'}
            className="adm-side-link"
            title={L('Open Storefront', 'فتح المتجر')}
          >
            <span className="adm-side-link-inner">
              <IconExternal size={16} />
              <span className="adm-nav-label">{L('Open Storefront', 'فتح المتجر')}</span>
            </span>
          </Link>
          <button
            type="button"
            className="adm-side-link adm-side-link--signout"
            title={L('Sign Out', 'تسجيل الخروج')}
            onClick={handleSignOut}
          >
            <span className="adm-side-link-inner">
              <IconSignOut size={16} />
              <span className="adm-nav-label">{L('Sign Out', 'تسجيل الخروج')}</span>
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
              aria-label={L('Open navigation menu', 'فتح قائمة التنقل')}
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

          <div className="adm-topbar-actions">
            {topbarActions}
            <button
              type="button"
              className="adm-lang-toggle"
              onClick={toggleLang}
              aria-label={L('Switch to Arabic', 'التبديل إلى الإنجليزية')}
              title={L('Switch to Arabic', 'التبديل إلى الإنجليزية')}
            >
              <IconGlobe size={15} />
              <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
            </button>
          </div>
        </header>

        <main className="adm-content" id="admin-main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
