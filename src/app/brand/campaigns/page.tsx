'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { brandListCampaigns, trackScreenView } from '@/lib/api';
import { BrandTopNav } from '@/components/BrandTopNav';
import type { BrandCampaignListItem } from '@/lib/api';

export default function BrandCampaignsListPage() {
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<BrandCampaignListItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await brandListCampaigns();
      setCampaigns(res.campaigns ?? []);
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de charger les campagnes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    trackScreenView('brand_campaigns_list');
  }, []);

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-3 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <img src="/aqera-logo.png" alt="AQERA" className="h-9 w-9 rounded-xl border border-slate-200 object-contain bg-slate-50 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-slate-500">AQERA</div>
              <div className="text-lg font-bold text-slate-900">Campaigns</div>
            </div>
          </div>
          <BrandTopNav activePath="/brand/campaigns" />
        </div>
      </header>

      <div className="mx-auto max-w-6xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Vos campagnes</h1>
          <button type="button" onClick={load} disabled={loading} className="aq-btn">
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
        </div>

        {error ? (
          <div className="mb-4 aq-alert-error">{error}</div>
        ) : null}

        {!loading && campaigns.length === 0 ? (
          <div className="aq-card p-8 text-center text-slate-600">
            Aucune campagne. Créez-en une depuis la page{' '}
            <Link href="/brand/missions" className="font-semibold text-[rgb(var(--aq-accent))] underline">Missions</Link>.
          </div>
        ) : (
          <div className="grid gap-4">
            {campaigns.map((c) => (
              <div key={c.id} className="aq-card p-5 hover:border-[rgba(120,160,255,0.3)] transition">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <Link href={`/brand/campaigns/${c.id}`} className="text-lg font-bold text-slate-900 hover:underline">
                      {c.name}
                    </Link>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {c.missionsCount} mission{c.missionsCount !== 1 ? 's' : ''} · Budget {(c.totalBudgetCents / 100).toFixed(2)} $
                    </p>
                    <div className="flex gap-3 mt-2">
                      <Link href={`/brand/campaigns/${c.id}`} className="text-xs font-medium text-slate-600 hover:underline">Analytics</Link>
                      <Link href={`/brand/campaigns/${c.id}/roi`} className="text-xs font-medium text-[rgb(var(--aq-accent))] hover:underline">ROI</Link>
                    </div>
                  </div>
                  <span
                    className={c.status === 'ACTIVE' ? 'aq-badge-success' : c.status === 'PAUSED' ? 'aq-badge-warning' : 'aq-badge-muted'}
                  >
                    {c.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
