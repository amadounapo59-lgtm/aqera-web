'use client';

import React, { useEffect } from 'react';
import AppShell from '@/components/AppShell';
import { trackScreenView } from '@/lib/api';

const BRAND_NAV = [
  { href: '/brand', label: 'Tableau de bord' },
  { href: '/brand/missions', label: 'Missions' },
  { href: '/brand/campaigns', label: 'Campaigns' },
  { href: '/brand/analytics', label: 'Analytics & ROI' },
  { href: '/brand/ai-campaign', label: 'AI Campaign Builder' },
  { href: '/brand/staff', label: 'Employés' },
  { href: '/brand/redeem', label: 'Valider une carte cadeau' },
  { href: '/brand/settings', label: 'Paramètres' },
];

export default function BrandStatsPage() {
  useEffect(() => {
    trackScreenView('brand_stats');
  }, []);

  return (
    <AppShell allowRoles={['BRAND', 'BRAND_OWNER', 'BRAND_STAFF']} title="Stats marque" nav={BRAND_NAV}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border p-4">
          <div className="text-lg font-semibold">Missions</div>
          <p className="mt-1 text-sm opacity-70">
            KPIs attendus: vues, clics, tentatives, approvals, coût, cashback distribué.
          </p>
          <div className="mt-3 text-sm opacity-80">
            À brancher sur les endpoints stats (à faire) : <code className="rounded bg-zinc-100 px-1">GET /brand/stats</code>
          </div>
        </div>
        <div className="rounded-xl border p-4">
          <div className="text-lg font-semibold">Cartes validées</div>
          <p className="mt-1 text-sm opacity-70">
            Historique des codes redeem, montant, date, utilisateur.
          </p>
          <div className="mt-3 text-sm opacity-80">
            À brancher : <code className="rounded bg-zinc-100 px-1">GET /brand/redeems</code>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
