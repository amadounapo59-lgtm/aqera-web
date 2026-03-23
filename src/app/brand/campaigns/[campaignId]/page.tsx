'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { brandGetCampaign, brandGetCampaignStats, trackScreenView } from '@/lib/api';
import type { CampaignStatsResponse } from '@/lib/api';
import { BrandTopNav } from '@/components/BrandTopNav';

const ACTION_LABELS: Record<string, string> = {
  LIKE: 'Likes',
  FOLLOW: 'Followers',
  COMMENT: 'Comments',
  STORY: 'Stories',
  POST: 'Posts',
};

export default function CampaignAnalyticsPage() {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const campaignId = params?.campaignId ? Number(params.campaignId) : null;
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<CampaignStatsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (campaignId == null || !Number.isFinite(campaignId)) return;
    setLoading(true);
    setError(null);
    try {
      const [campaignRes, statsRes] = await Promise.all([
        brandGetCampaign(campaignId).catch(() => null),
        brandGetCampaignStats(campaignId),
      ]);
      setStats(statsRes);
      if (!campaignRes && !statsRes) setError('Campagne introuvable');
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de charger les statistiques');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (campaignId != null) load();
  }, [campaignId]);

  useEffect(() => {
    trackScreenView('brand_campaign_analytics');
  }, []);

  const aiInsight = useMemo(() => {
    if (!stats?.actions) return null;
    const follow = stats.actions['FOLLOW'];
    const like = stats.actions['LIKE'];
    if (!follow || !like || follow.target === 0 || like.target === 0) return null;
    const followRate = follow.completed / follow.target;
    const likeRate = like.completed / like.target;
    if (followRate > likeRate) {
      return 'Vos missions Follow se remplissent plus vite que les Likes. Pensez à ajouter des missions Like pour augmenter l\'engagement.';
    }
    if (likeRate > followRate) {
      return 'Les Likes progressent bien. Vous pouvez ajouter des missions Follow pour développer votre audience.';
    }
    return 'L\'équilibre entre Likes et Follows est bon. Continuez à suivre les métriques.';
  }, [stats?.actions]);

  if (campaignId == null || !Number.isFinite(campaignId)) {
    return (
      <main className="aq-main min-h-screen p-6">
        <p className="text-slate-600">ID de campagne invalide.</p>
        <Link href="/brand/campaigns" className="text-[rgb(var(--aq-primary))] underline mt-2 inline-block">
          Retour aux campagnes
        </Link>
      </main>
    );
  }

  if (loading && !stats) {
    return (
      <main className="aq-main min-h-screen p-6">
        <div className="mx-auto max-w-6xl">Chargement…</div>
      </main>
    );
  }

  if (error && !stats) {
    return (
      <main className="aq-main min-h-screen p-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-red-400">{error}</p>
          <Link href="/brand/campaigns" className="text-[rgb(var(--aq-primary))] underline mt-2 inline-block">
            Retour aux campagnes
          </Link>
        </div>
      </main>
    );
  }

  const s = stats!;
  const chartData = (s.dailyProgress ?? []).map((d) => ({
    date: d.date.slice(5),
    actions: d.actions,
    fullDate: d.date,
  }));

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/aqera-logo.png"
              alt="AQERA"
              className="h-9 w-9 rounded-xl border border-slate-200 object-contain bg-slate-50 shrink-0"
            />
            <div>
              <div className="text-xs font-semibold text-slate-500">AQERA</div>
              <div className="text-lg font-bold text-slate-900">Campaign Analytics</div>
            </div>
          </div>
          <BrandTopNav activePath={pathname || ''} />
        </div>
      </header>

      <div className="mx-auto max-w-6xl p-6">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Link href="/brand/campaigns" className="text-sm text-slate-600 hover:text-slate-900">← Campagnes</Link>
            <Link href={`/brand/campaigns/${campaignId}/roi`} className="text-sm font-medium text-[rgb(var(--aq-primary))] hover:underline">ROI</Link>
            <h1 className="text-2xl font-bold text-slate-900">{s.campaignName}</h1>
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="rounded-xl border aq-btn"
          >
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
        </div>

        {error ? (
          <div className="mb-4 aq-alert-warning text-sm">
            {error}
          </div>
        ) : null}

        {/* SECTION 1 — Campaign Summary */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Résumé de la campagne</h2>
          <div className="flex flex-wrap gap-4 items-center">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                s.status === 'ACTIVE' ? 'aq-badge-success' : s.status === 'PAUSED' ? 'aq-badge-warning' : 'aq-badge-muted'
              }`}
            >
              {s.status}
            </span>
            <div className="flex gap-6 flex-wrap">
              <div>
                <span className="text-sm text-slate-400">Budget</span>
                <p className="font-semibold text-slate-900">{(s.budgetCents / 100).toFixed(2)} $</p>
              </div>
              <div>
                <span className="text-sm text-slate-400">Dépensé</span>
                <p className="font-semibold text-slate-900">{(s.spentCents / 100).toFixed(2)} $</p>
              </div>
              <div>
                <span className="text-sm text-slate-400">Restant</span>
                <p className="font-semibold text-slate-900">{(s.remainingCents / 100).toFixed(2)} $</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2 — Action Progress */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Progression des actions</h2>
          <div className="space-y-4">
            {Object.entries(s.actions ?? {}).map(([code, { completed, target }]) => (
              <div key={code}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-slate-700">{ACTION_LABELS[code] ?? code}</span>
                  <span className="text-slate-600">
                    {completed} / {target}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[rgb(var(--aq-primary))] transition-all"
                    style={{ width: `${target ? Math.min(100, (100 * completed) / target) : 0}%` }}
                  />
                </div>
              </div>
            ))}
            {(!s.actions || Object.keys(s.actions).length === 0) && (
              <p className="text-sm text-slate-400">Aucune action pour l’instant.</p>
            )}
          </div>
        </section>

        {/* SECTION 3 — Cost Per Action */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Coût par action</h2>
          <div className="flex flex-wrap gap-6">
            {Object.entries(s.costPerAction ?? {}).map(([code, cents]) => (
              <div key={code}>
                <span className="text-sm text-slate-400">{ACTION_LABELS[code] ?? code}</span>
                <p className="font-semibold text-slate-900">{(cents / 100).toFixed(2)} $</p>
              </div>
            ))}
            {(!s.costPerAction || Object.keys(s.costPerAction).length === 0) && (
              <p className="text-sm text-slate-400">—</p>
            )}
          </div>
        </section>

        {/* SECTION 4 — Activity Chart */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Activité quotidienne</h2>
          {chartData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDate}
                    formatter={(value?: number) => [`${value ?? 0} actions`, 'Actions']}
                  />
                  <Bar dataKey="actions" name="Actions" radius={[4, 4, 0, 0]}>
                    {chartData.map((_, i) => (
                      <Cell key={i} fill="rgb(var(--aq-primary))" fillOpacity={0.85} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Aucune donnée quotidienne pour l’instant.</p>
          )}
        </section>

        {/* SECTION 5 — AI Insights */}
        <section className="aq-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">AI Campaign Insights</h2>
          <p className="text-slate-700 text-sm">
            {aiInsight ??
              'Une fois que des missions seront validées, des recommandations personnalisées apparaîtront ici.'}
          </p>
        </section>
      </div>
    </main>
  );
}
