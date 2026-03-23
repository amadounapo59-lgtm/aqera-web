'use client';

import React from 'react';
import Link from 'next/link';
import { clearAuth, getUser } from '@/lib/auth';
import { usePathname, useRouter } from 'next/navigation';

function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + '/');
  return (
    <Link
      href={href}
      className={`aq-nav-link ${active ? 'active' : ''}`}
    >
      {label}
    </Link>
  );
}

export default function AppShell({
  children,
  title,
  nav,
  allowRoles,
}: {
  children: React.ReactNode;
  title?: string;
  nav?: { href: string; label: string }[];
  allowRoles?: string[];
}) {
  const router = useRouter();
  const user = getUser();

  if (allowRoles?.length && user && !allowRoles.includes(user.role || '')) {
    router.replace('/');
    return null;
  }

  const logout = () => {
    clearAuth();
    router.replace('/');
  };

  return (
    <div className="min-h-screen relative z-10">
      <header className="aq-topbar">
        <div className="aq-container py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/aqera-logo.png"
              alt="AQERA"
              className="h-9 w-9 rounded-xl border border-slate-200 object-contain bg-slate-50 shrink-0"
            />
            <div>
              <div className="text-xs font-semibold text-slate-500">AQERA</div>
              <div className="text-lg font-bold text-slate-900">{title || 'Dashboard'}</div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {(nav || []).map((item) => (
              <NavLink key={item.href} href={item.href} label={item.label} />
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <span className="hidden sm:inline aq-pill">
                {(user.role || 'USER').toUpperCase()} · {user.email}
              </span>
            ) : null}
            <button onClick={logout} className="aq-btn text-slate-800 hover:text-slate-900" type="button">
              Déconnexion
            </button>
          </div>
        </div>

        {(nav || []).length ? (
          <div className="md:hidden aq-container pb-3 flex items-center gap-2 border-t border-slate-200 pt-3 flex-wrap">
            {(nav || []).map((item) => (
              <NavLink key={item.href} href={item.href} label={item.label} />
            ))}
          </div>
        ) : null}
      </header>

      <main className="aq-container py-8 aq-main">{children}</main>
    </div>
  );
}
