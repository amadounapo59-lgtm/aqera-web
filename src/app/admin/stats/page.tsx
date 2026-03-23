'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { adminGetStats, trackScreenView, type AdminStatsResponse } from '@/lib/api';

export default function AdminStatsPage() {
  const [data, setData] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminGetStats();
      setData(res);
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de charger les stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    trackScreenView('admin_stats');
  }, []);

  return (
    <AppShell
      title="Statistiques"
      nav={[
        { href: '/admin', label: "Vue d'ensemble" },
        { href: '/admin/attempts', label: 'Approvals' },
        { href: '/admin/missions', label: 'Campagne marque à approuver' },
        { href: '/admin/brands', label: 'Comptes marque' },
        { href: '/admin/applications', label: 'Demandes marques' },
        { href: '/admin/platform', label: 'Budget AQERA' },
        { href: '/admin/stats', label: 'Stats' },
        { href: '/admin/analytics', label: 'Analytics KPI' },
        { href: '/admin/ai-risk', label: 'AI Risk Monitor' },
      ]}
      allowRoles={['ADMIN']}
    >
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">KPIs MVP</h1>
        <button type="button" onClick={load} disabled={loading} className="aq-btn">
          {loading ? 'Chargement…' : 'Rafraîchir'}
        </button>
      </div>

      {error ? <div className="mt-4 aq-alert-error">{error}</div> : null}

      {loading && !data ? (
        <div className="mt-6 text-neutral-500">Chargement des statistiques…</div>
      ) : data ? (
        <div className="mt-6 space-y-8">
          {/* Users */}
          <section className="aq-card p-5">
            <h2 className="text-lg font-bold text-slate-900">Utilisateurs</h2>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              <KpiCard title="Users totaux" value={data.users.total} />
              <KpiCard title="Actifs (7j)" value={data.users.active7d} hint="lastActiveAt" />
              <KpiCard title="Actifs (30j)" value={data.users.active30d} hint="lastActiveAt" />
            </div>
          </section>

          {/* Tentatives */}
          <section className="aq-card p-5">
            <h2 className="text-lg font-bold text-slate-900">Tentatives de missions</h2>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              <KpiCard title="PENDING" value={data.attempts.PENDING} />
              <KpiCard title="APPROVED" value={data.attempts.APPROVED} />
              <KpiCard title="REJECTED" value={data.attempts.REJECTED} />
            </div>
          </section>

          {/* Cashback */}
          <section className="aq-card p-5">
            <h2 className="text-lg font-bold text-slate-900">Cashback</h2>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <KpiCard
                title="Distribué (CREDIT)"
                value={`${(data.cashback.distributedCents / 100).toFixed(2)} $`}
              />
              <KpiCard
                title="Dépensé (DEBIT)"
                value={`${(data.cashback.spentCents / 100).toFixed(2)} $`}
              />
            </div>
          </section>

          {/* Achats cartes cadeaux */}
          <section className="aq-card p-5">
            <h2 className="text-lg font-bold text-slate-900">Achats cartes cadeaux</h2>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <KpiCard title="ACTIVE" value={data.giftCardPurchases.ACTIVE} />
              <KpiCard title="USED" value={data.giftCardPurchases.USED} />
            </div>
          </section>

          {/* Top marques */}
          <section className="aq-card p-5">
            <h2 className="text-lg font-bold text-slate-900">Top marques</h2>
            <p className="text-sm text-neutral-500 mt-1">Par nombre de missions créées</p>
            {data.topBrands.length === 0 ? (
              <p className="mt-4 text-neutral-500">Aucune donnée</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {data.topBrands.map((b) => (
                  <li key={b.brandId} className="flex justify-between items-center py-2 border-b border-neutral-100 last:border-0">
                    <span className="font-medium text-slate-900">{b.brandName}</span>
                    <span className="text-neutral-600">{b.missionsCount} missions</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Top missions */}
          <section className="aq-card p-5">
            <h2 className="text-lg font-bold text-slate-900">Top missions</h2>
            <p className="text-sm text-neutral-500 mt-1">Par nombre de tentatives</p>
            {data.topMissions.length === 0 ? (
              <p className="mt-4 text-neutral-500">Aucune donnée</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {data.topMissions.map((m) => (
                  <li key={m.missionId} className="flex justify-between items-start gap-4 py-2 border-b border-neutral-100 last:border-0">
                    <div>
                      <div className="font-medium text-slate-900">{m.title}</div>
                      <div className="text-xs text-neutral-500">{m.brandName}</div>
                    </div>
                    <span className="text-neutral-600 whitespace-nowrap">{m.attemptsCount} tentatives</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}

function KpiCard({ title, value, hint }: { title: string; value: number | string; hint?: string }) {
  return (
    <div className="aq-card-soft p-4">
      <div className="text-sm text-neutral-500">{title}</div>
      <div className="mt-1 text-2xl font-extrabold text-slate-900">{value}</div>
      {hint ? <div className="mt-1 text-xs text-neutral-400">{hint}</div> : null}
    </div>
  );
}
