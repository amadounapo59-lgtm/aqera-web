'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { brandListCampaigns, trackScreenView } from '@/lib/api';
import { BrandTopNav } from '@/components/BrandTopNav';
import type { BrandCampaignListItem } from '@/lib/api';

/**
 * Vue dédiée Analytics & ROI : mêmes données que Campaigns, focus sur les liens Analytics + ROI.
 */
export default function BrandAnalyticsPage() {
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
    trackScreenView('brand_analytics_roi');
  }, []);

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-3 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/aqera-logo.png"
              alt="AQERA"
              className="h-9 w-9 rounded-xl border border-slate-200 object-contain bg-slate-50 shrink-0"
            />
            <div>
              <div className="text-xs font-semibold text-slate-500">AQERA</div>
              <div className="text-lg font-bold text-slate-900">Analytics & ROI</div>
            </div>
          </div>
          <BrandTopNav activePath="/brand/analytics" />
        </div>
      </header>

      <div className="mx-auto max-w-6xl p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Performance par campagne</h1>
            <p className="text-sm text-slate-500 mt-1">
              Ouvre <strong className="text-slate-700">Analytics</strong> pour les stats détaillées, ou{' '}
              <strong className="text-[rgb(var(--aq-accent))]">ROI</strong> pour le score et les projections.
            </p>
          </div>
          <button type="button" onClick={load} disabled={loading} className="aq-btn">
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
        </div>

        {error ? <div className="mb-4 aq-alert-error">{error}</div> : null}

        {!loading && campaigns.length === 0 ? (
          <div className="aq-card p-8 text-center text-slate-600">
            Aucune campagne pour l’instant. Crée une campagne depuis{' '}
            <Link href="/brand/missions" className="font-semibold text-[rgb(var(--aq-accent))] underline">
              Missions
            </Link>{' '}
            ou l’
            <Link href="/brand/ai-campaign" className="font-semibold text-[rgb(var(--aq-accent))] underline">
              AI Campaign Builder
            </Link>
            .
          </div>
        ) : (
          <div className="grid gap-4">
            {campaigns.map((c) => (
              <div key={c.id} className="aq-card p-5 hover:border-[rgba(120,160,255,0.3)] transition">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <Link
                      href={`/brand/campaigns/${c.id}`}
                      className="text-lg font-bold text-slate-900 hover:underline"
                    >
                      {c.name}
                    </Link>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {c.missionsCount} mission{c.missionsCount !== 1 ? 's' : ''} · Budget{' '}
                      {(c.totalBudgetCents / 100).toFixed(2)} $
                    </p>
                    <div className="flex gap-4 mt-3">
                      <Link
                        href={`/brand/campaigns/${c.id}`}
                        className="text-sm font-semibold text-slate-800 hover:underline"
                      >
                        → Analytics campagne
                      </Link>
                      <Link
                        href={`/brand/campaigns/${c.id}/roi`}
                        className="text-sm font-semibold text-[rgb(var(--aq-accent))] hover:underline"
                      >
                        → ROI & projections
                      </Link>
                    </div>
                  </div>
                  <span
                    className={
                      c.status === 'ACTIVE'
                        ? 'aq-badge-success'
                        : c.status === 'PAUSED'
                          ? 'aq-badge-warning'
                          : 'aq-badge-muted'
                    }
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
