import RootShell from '../../components/RootShell';
import { AdminI18nProvider } from '../../components/admin/AdminI18nProvider';

export const metadata = {
  title: 'Admin Dashboard | Al Rayees SDN BHD',
  description: 'Storefront administration — products, inventory, orders and analytics.',
  robots: { index: false, follow: false },
  icons: { icon: '/assets/images/favicon_icon.png', apple: '/assets/images/icon-192.png' },
  other: { google: 'notranslate' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0a2419',
};

const ADMIN_BOOTSTRAP_SCRIPT = `
(function () {
  try {
    var host = location.hostname;
    var isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    if ('serviceWorker' in navigator) {
      if (isLocal) {
        var hadController = Boolean(navigator.serviceWorker.controller);
        navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) { return r.unregister(); }));
        }).then(function (results) {
          if ('caches' in window) {
            return caches.keys().then(function (keys) {
              return Promise.all(
                keys
                  .filter(function (k) { return k.indexOf('alrayees-') === 0; })
                  .map(function (k) { return caches.delete(k); })
              );
            }).then(function () { return results; });
          }
          return results;
        }).then(function (results) {
          if (hadController && results && results.length && !sessionStorage.getItem('__adm_sw_purged')) {
            sessionStorage.setItem('__adm_sw_purged', '1');
            location.reload();
          }
        }).catch(function () {});
      } else {
        navigator.serviceWorker.getRegistrations().then(function (regs) {
          regs.forEach(function (r) { r.update().catch(function () {}); });
        }).catch(function () {});
      }
    }
  } catch (e) {}

  function isHydrated(el) {
    if (!el) return false;
    var keys = Object.keys(el);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf('__react') === 0) return true;
    }
    return false;
  }

  window.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('#adm-pass-toggle') : null;
    if (!btn || isHydrated(btn)) return;
    var input = document.getElementById('adm-pass');
    if (!input) return;
    var nextVisible = input.type === 'password';
    input.type = nextVisible ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(nextVisible));
    btn.setAttribute('aria-label', nextVisible ? 'Hide password' : 'Show password');
  });

  window.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || form.id !== 'adm-login-form' || e.defaultPrevented) return;
    e.preventDefault();
    var input = document.getElementById('adm-pass');
    var btn = document.getElementById('adm-login-submit');
    var errEl = document.getElementById('adm-login-error');
    var pw = input ? input.value : '';
    if (!pw) {
      if (errEl) {
        errEl.textContent = 'Please enter the admin password.';
        errEl.style.display = 'block';
      }
      if (input) input.focus();
      return;
    }
    if (btn && btn.disabled) return;
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Signing in\\u2026';
    }
    if (errEl) {
      errEl.textContent = '';
      errEl.style.display = 'none';
    }
    fetch('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-admin-csrf': '1' },
      body: JSON.stringify({ password: pw })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok && data.ok, error: data.error };
      });
    }).then(function (out) {
      if (!out.ok) {
        if (errEl) {
          errEl.textContent = out.error || 'Sign in failed.';
          errEl.style.display = 'block';
        }
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Sign In';
        }
        return;
      }
      window.location.href = '/admin';
    }).catch(function () {
      if (errEl) {
        errEl.textContent = 'Unable to reach the server. Please try again.';
        errEl.style.display = 'block';
      }
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Sign In';
      }
    });
  });
})();
`;

export default function AdminLayout({ children }) {
  return (
    <RootShell
      bodyClassName="adm-body"
      preconnect={[
        { href: 'https://fonts.googleapis.com', crossOrigin: false },
        { href: 'https://fonts.gstatic.com', crossOrigin: true },
      ]}
      fonts="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Outfit:wght@400;500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap"
      css={['/assets/css/variables.css', '/assets/css/reset.css', '/assets/css/admin.css?v=20261203-3']}
      scripts={[]}
    >
      <AdminI18nProvider>
        {children}
      </AdminI18nProvider>
      <script dangerouslySetInnerHTML={{ __html: ADMIN_BOOTSTRAP_SCRIPT }} />
    </RootShell>
  );
}
