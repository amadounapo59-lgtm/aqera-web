'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import { adminListAttempts, adminListMissions, trackScreenView } from '@/lib/api';

export default function AdminOverviewPage() {
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [pendingMissionsCount, setPendingMissionsCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        const [attemptsRes, missionsRes] = await Promise.all([
          adminListAttempts('PENDING'),
          adminListMissions('PENDING_APPROVAL'),
        ]);
        setPendingCount(attemptsRes.attempts?.length ?? 0);
        setPendingMissionsCount(missionsRes.missions?.length ?? 0);
      } catch (e: any) {
        setPendingCount(null);
        setPendingMissionsCount(null);
        setError(e?.message ?? 'Impossible de charger');
      }
    })();
  }, []);

  useEffect(() => {
    trackScreenView('admin_overview');
  }, []);

  const cards = useMemo(
    () => [
      {
        title: 'Approvals missions',
        desc: 'Valider/refuser les tentatives PENDING.',
        value: pendingCount === null ? '—' : `${pendingCount}`,
        href: '/admin/attempts',
        cta: 'Ouvrir',
      },
      {
        title: 'Campagne marque à approuver',
        desc: 'Approuver les missions créées par les marques (visibles utilisateurs après approbation).',
        value: pendingMissionsCount === null ? '—' : `${pendingMissionsCount}`,
        href: '/admin/missions',
        cta: 'Ouvrir',
      },
      {
        title: 'Comptes marque',
        desc: 'Suspendre ou supprimer un compte marque.',
        value: '—',
        href: '/admin/brands',
        cta: 'Gérer',
      },
      {
        title: 'Demandes marques',
        desc: 'Valider/refuser les inscriptions de nouvelles marques.',
        value: '—',
        href: '/admin/applications',
        cta: 'Gérer',
      },
      {
        title: 'Budget AQERA',
        desc: 'Budget plateforme et campagnes AQERA (parrainage, follow, etc.).',
        value: 'Plateforme',
        href: '/admin/platform',
        cta: 'Ouvrir',
      },
      {
        title: 'Stats',
        desc: 'KPIs (wallet, achats, missions).',
        value: '—',
        href: '/admin/stats',
        cta: 'Voir',
      },
      {
        title: 'Analytics KPI V2/V3',
        desc: 'Métriques journalières, TrustScore, performance par type de mission.',
        value: '—',
        href: '/admin/analytics',
        cta: 'Ouvrir',
      },
      {
        title: 'AI Risk Monitor',
        desc: 'Résumé et explications IA sur les utilisateurs à risque (suggestions uniquement).',
        value: '—',
        href: '/admin/ai-risk',
        cta: 'Ouvrir',
      },
    ],
    [pendingCount, pendingMissionsCount],
  );

  return (
    <AppShell title="Admin" nav={[
      { href: '/admin', label: 'Vue d\'ensemble' },
      { href: '/admin/attempts', label: 'Approvals' },
      { href: '/admin/missions', label: 'Campagne marque à approuver' },
      { href: '/admin/brands', label: 'Comptes marque' },
      { href: '/admin/applications', label: 'Demandes marques' },
      { href: '/admin/platform', label: 'Budget AQERA' },
      { href: '/admin/stats', label: 'Stats' },
      { href: '/admin/analytics', label: 'Analytics KPI' },
      { href: '/admin/ai-risk', label: 'AI Risk Monitor' },
    ]}>
      {error ? (
        <div className="aq-alert-error mb-6">{error}</div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.title}
            href={c.href}
            className="block aq-stat-card p-5 hover:border-[rgba(120,160,255,0.25)]"
          >
            <div className="text-sm text-slate-500">{c.desc}</div>
            <div className="mt-2 text-lg font-semibold text-slate-900">{c.title}</div>
            <div className="mt-1 text-3xl font-extrabold text-slate-900">{c.value}</div>
            <div className="mt-4">
              <span className="aq-btn-primary inline-flex">{c.cta}</span>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 text-sm text-slate-400">
        Prochaines étapes côté backend: endpoints Admin pour <b>Brands</b> (demandes + approve) et endpoints <b>Stats</b>.
      </div>
    </AppShell>
  );
}
