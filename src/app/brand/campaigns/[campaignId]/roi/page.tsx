'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import {
  brandGetCampaignRoi,
  brandGetSettings,
  brandPatchSettings,
  trackScreenView,
} from '@/lib/api';
import { clearAuth } from '@/lib/auth';
import type { CampaignRoiResponse, BrandSettingsResponse } from '@/lib/api';

function BrandNav() {
  const router = useRouter();
  return (
    <nav className="flex items-center gap-1 flex-wrap">
      <Link href="/brand" className="aq-nav-link">Tableau de bord</Link>
      <Link href="/brand/missions" className="aq-nav-link">Missions</Link>
      <Link href="/brand/campaigns" className="aq-nav-link active">Campaigns</Link>
      <Link href="/brand/ai-campaign" className="aq-nav-link">AI Campaign Builder</Link>
      <Link href="/brand/staff" className="aq-nav-link">Employés</Link>
      <Link href="/brand/redeem" className="aq-nav-link">Valider une carte</Link>
      <Link href="/brand/settings" className="aq-nav-link">Paramètres</Link>
      <button type="button" onClick={() => { clearAuth(); router.replace('/'); }} className="aq-btn text-red-300 hover:text-red-200">Déconnexion</button>
    </nav>
  );
}

const GRADE_COLOR: Record<string, string> = {
  EXCELLENT: 'aq-badge-success',
  GOOD: 'aq-badge-success',
  AVERAGE: 'aq-badge-warning',
  POOR: 'aq-badge-danger',
};

const SUBSCORE_NAMES: Record<string, string> = {
  costScore: 'Coût',
  volumeScore: 'Volume',
  qualityScore: 'Qualité',
  conversionScore: 'Conversion',
  platformConsistencyScore: 'Plateforme',
  typeMixQualityScore: 'Mix types',
};
const SUBSCORE_MAX: Record<string, number> = {
  costScore: 30,
  volumeScore: 15,
  qualityScore: 15,
  conversionScore: 20,
  platformConsistencyScore: 10,
  typeMixQualityScore: 10,
};

export default function CampaignRoiPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const campaignId = params?.campaignId ? Number(params.campaignId) : null;
  const [showCreatedBanner, setShowCreatedBanner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [roi, setRoi] = useState<CampaignRoiResponse | null>(null);
  const [settings, setSettings] = useState<BrandSettingsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [settingsForm, setSettingsForm] = useState({ aovCents: 0, visitRateBps: 800, leadRateBps: 200, purchaseRateBps: 150 });

  useEffect(() => {
    if (searchParams.get('created') === '1') {
      setShowCreatedBanner(true);
      router.replace(`/brand/campaigns/${campaignId}/roi`);
    }
  }, [searchParams, campaignId, router]);

  const load = async () => {
    if (campaignId == null || !Number.isFinite(campaignId)) return;
    setLoading(true);
    setError(null);
    try {
      const [roiRes, settingsRes] = await Promise.all([
        brandGetCampaignRoi(campaignId),
        brandGetSettings().catch(() => null),
      ]);
      setRoi(roiRes);
      setSettings(settingsRes ?? null);
      if (settingsRes) {
        setSettingsForm({
          aovCents: settingsRes.avgOrderValueCents,
          visitRateBps: settingsRes.visitRateBps,
          leadRateBps: settingsRes.leadRateBps,
          purchaseRateBps: settingsRes.purchaseRateBps,
        });
      } else if (roiRes?.assumptions) {
        setSettingsForm({
          aovCents: roiRes.assumptions.aovCents,
          visitRateBps: roiRes.assumptions.visitRateBps,
          leadRateBps: roiRes.assumptions.leadRateBps,
          purchaseRateBps: roiRes.assumptions.purchaseRateBps,
        });
      }
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de charger le ROI');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (campaignId != null) load();
  }, [campaignId]);

  useEffect(() => {
    trackScreenView('brand_campaign_roi');
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await brandPatchSettings({
        avgOrderValueCents: settingsForm.aovCents,
        visitRateBps: settingsForm.visitRateBps,
        leadRateBps: settingsForm.leadRateBps,
        purchaseRateBps: settingsForm.purchaseRateBps,
      });
      await load();
    } catch (e: any) {
      setError(e?.message ?? 'Erreur sauvegarde paramètres');
    } finally {
      setSavingSettings(false);
    }
  };

  if (campaignId == null || !Number.isFinite(campaignId)) {
    return (
      <main className="aq-main min-h-screen p-6">
        <p className="text-white/70">ID de campagne invalide.</p>
        <Link href="/brand/campaigns" className="text-[rgb(var(--aq-accent))] underline mt-2 inline-block">Retour aux campagnes</Link>
      </main>
    );
  }

  if (loading && !roi) {
    return (
      <main className="aq-main min-h-screen p-6">
        <div className="mx-auto max-w-6xl text-white/70">Chargement…</div>
      </main>
    );
  }

  if (error && !roi) {
    return (
      <main className="aq-main min-h-screen p-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-red-400">{error}</p>
          <Link href="/brand/campaigns" className="text-[rgb(var(--aq-accent))] underline mt-2 inline-block">Retour aux campagnes</Link>
        </div>
      </main>
    );
  }

  const r = roi!;
  const chartData = (r.dailyStats ?? []).map((d) => ({ date: d.date.slice(5), approvedActions: d.approvedActions, fullDate: d.date }));

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-3 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <img src="/aqera-logo.png" alt="AQERA" className="h-9 w-9 rounded-xl border border-white/10 object-contain bg-white/5 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-white/60">AQERA</div>
              <div className="text-lg font-bold text-white">Campaign ROI</div>
            </div>
          </div>
          <BrandNav />
        </div>
      </header>

      <div className="mx-auto max-w-6xl p-6">
        {showCreatedBanner ? (
          <div className="mb-4 aq-alert-success flex items-center justify-between gap-3">
            <span className="font-semibold">Campagne créée avec succès ✅</span>
            <button type="button" onClick={() => setShowCreatedBanner(false)} className="text-sm font-medium underline">
              Fermer
            </button>
          </div>
        ) : null}

        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Link href={`/brand/campaigns/${campaignId}`} className="text-sm text-white/70 hover:text-white">← Analytics</Link>
            <Link href="/brand/campaigns" className="text-sm text-white/70 hover:text-white">Campagnes</Link>
            <h1 className="text-2xl font-bold text-white">{r.campaignName}</h1>
          </div>
          <button type="button" onClick={load} disabled={loading} className="aq-btn">
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
        </div>

        {error ? <div className="mb-4 aq-alert-warning">{error}</div> : null}

        {/* Simple: 1) ROI Score + grade + Spent + trend */}
        <section className="mb-6 aq-card p-6 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-2xl bg-[rgb(var(--aq-primary))]/20 flex items-center justify-center">
              <span className="text-4xl font-extrabold text-[rgb(var(--aq-accent))]">{r.roiScore}</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Score ROI</h2>
              <span className={`inline-block mt-1 rounded-full px-3 py-1 text-sm font-semibold ${GRADE_COLOR[r.grade] ?? 'aq-badge-muted'}`}>
                {r.grade}
              </span>
              <p className="text-sm text-white/60 mt-2">Dépensé: <strong>{(r.metrics.totalSpentCents / 100).toFixed(2)} $</strong></p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className={`text-sm font-medium ${r.trend === 'UP' ? 'text-green-400' : r.trend === 'DOWN' ? 'text-red-400' : 'text-white/50'}`}>
              {r.trend === 'UP' ? '↑ En hausse' : r.trend === 'DOWN' ? '↓ En baisse' : '→ Stable'}
            </span>
            <button type="button" onClick={() => setShowAdvanced((v) => !v)} className="aq-btn">
              {showAdvanced ? 'Masquer les détails' : 'Voir détails avancés'}
            </button>
          </div>
        </section>

        {/* Simple: 2) 4 key metrics */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Métriques clés</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Actions approuvées</p>
              <p className="font-bold text-white">{r.metrics.approvedActions}</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Coût par action</p>
              <p className="font-bold text-white">{(r.metrics.costPerActionCents / 100).toFixed(2)} $</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Taux rejet %</p>
              <p className="font-bold text-white">{r.metrics.rejectionRate}%</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Actions / jour</p>
              <p className="font-bold text-white">{r.metrics.actionsPerDay.toFixed(2)}</p>
            </div>
          </div>
        </section>

        {/* Simple: 3) Mission type progress bars */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Par type de mission</h2>
          {r.breakdown.byMissionType.length === 0 ? (
            <p className="text-sm text-white/50">Aucune donnée</p>
          ) : (
            <div className="space-y-3">
              {r.breakdown.byMissionType.map(({ missionType, count }) => {
                const total = r.metrics.approvedActions || 1;
                const pct = (count / total) * 100;
                return (
                  <div key={missionType}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-white/80">{missionType}</span>
                      <span className="text-white/60">{count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full rounded-full bg-[rgb(var(--aq-primary))]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Simple: 4) Trend chart */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Activité quotidienne (approuvées)</h2>
          {chartData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDate}
                    formatter={(v?: number) => [v ?? 0, 'Actions']}
                  />
                  <Bar dataKey="approvedActions" name="Actions" fill="rgb(var(--aq-primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-white/50">Aucune donnée quotidienne.</p>
          )}
        </section>

        {/* Simple: 5) Top 3 insights */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Recommandations</h2>
          <ul className="space-y-2">
            {(r.insights ?? []).slice(0, 3).map((text, i) => (
              <li key={i} className="flex gap-2 text-sm text-white/80">
                <span className="text-[rgb(var(--aq-primary))]">•</span>
                {text}
              </li>
            ))}
            {(r.insights ?? []).length === 0 && <p className="text-sm text-white/50">Aucune recommandation pour l’instant.</p>}
          </ul>
        </section>

        {showAdvanced && (
          <>
        {/* Advanced: Subscore bars */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Sous-scores (max 100)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(r.subscores).map(([key, value]) => {
              const maxVal = SUBSCORE_MAX[key] ?? 10;
              const pct = maxVal > 0 ? Math.min(100, (value / maxVal) * 100) : 0;
              return (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-white/80">{SUBSCORE_NAMES[key] ?? key}</span>
                    <span className="text-white/60">{value}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[rgb(var(--aq-primary))]"
                      style={{ width: pct + '%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3) Metrics grid */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Métriques</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Actions approuvées</p>
              <p className="font-bold text-white">{r.metrics.approvedActions}</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Rejetées / En attente</p>
              <p className="font-bold text-white">{r.metrics.rejectedActions} / {r.metrics.pendingActions}</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Coût par action</p>
              <p className="font-bold text-white">{(r.metrics.costPerActionCents / 100).toFixed(2)} $</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Actions / jour</p>
              <p className="font-bold text-white">{r.metrics.actionsPerDay.toFixed(2)}</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Taux rejet %</p>
              <p className="font-bold text-white">{r.metrics.rejectionRate}%</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Dépensé total</p>
              <p className="font-bold text-white">{(r.metrics.totalSpentCents / 100).toFixed(2)} $</p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* 4) Platform breakdown */}
          <section className="aq-card p-6">
            <h2 className="text-lg font-bold text-white mb-4">Par plateforme</h2>
            {r.breakdown.byPlatform.length === 0 ? (
              <p className="text-sm text-white/50">Aucune donnée</p>
            ) : (
              <ul className="space-y-2">
                {r.breakdown.byPlatform.map(({ platform, count }) => (
                  <li key={platform} className="flex justify-between text-sm">
                    <span className="font-medium">{platform}</span>
                    <span>{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {/* 5) Mission type breakdown */}
          <section className="aq-card p-6">
            <h2 className="text-lg font-bold text-white mb-4">Par type de mission</h2>
            {r.breakdown.byMissionType.length === 0 ? (
              <p className="text-sm text-white/50">Aucune donnée</p>
            ) : (
              <ul className="space-y-2">
                {r.breakdown.byMissionType.map(({ missionType, count }) => (
                  <li key={missionType} className="flex justify-between text-sm">
                    <span className="font-medium">{missionType}</span>
                    <span>{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* 6) Benchmark comparison */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Benchmark</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">CPA moyen (toutes campagnes)</p>
              <p className="font-bold text-white">{(r.benchmark.averageCPA / 100).toFixed(2)} $</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Taux rejet moyen</p>
              <p className="font-bold text-white">{r.benchmark.averageRejectionRate}%</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Actions/jour moyen</p>
              <p className="font-bold text-white">{r.benchmark.averageActionsPerDay.toFixed(2)}</p>
            </div>
          </div>
          {r.benchmark.campaignPerformanceVsAverage.length > 0 && (
            <ul className="list-disc list-inside text-sm text-white/80">
              {r.benchmark.campaignPerformanceVsAverage.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          )}
        </section>

        {/* Projections */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Projections (estimation pilote)</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Visites profil estimées</p>
              <p className="font-bold text-white">{r.projections.estimatedProfileVisits}</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Leads estimés</p>
              <p className="font-bold text-white">{r.projections.estimatedLeads}</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Achats estimés</p>
              <p className="font-bold text-white">{r.projections.estimatedPurchases}</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">Revenu projeté</p>
              <p className="font-bold text-white">{(r.projections.projectedRevenueCents / 100).toFixed(2)} $</p>
            </div>
            <div className="aq-card-soft p-3">
              <p className="text-xs text-white/50">ROI multiple</p>
              <p className="font-bold text-white">{r.projections.projectedRoiMultiple}x</p>
            </div>
          </div>
          <p className="text-xs text-white/50 mt-2">{r.assumptions.note}</p>
        </section>

        {/* 9) AI Insights */}
        <section className="mb-6 aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Recommandations</h2>
          <ul className="space-y-2">
            {(r.insights ?? []).map((text, i) => (
              <li key={i} className="flex gap-2 text-sm text-white/80">
                <span className="text-[rgb(var(--aq-primary))]">•</span>
                {text}
              </li>
            ))}
          </ul>
        </section>

        {/* 10) Brand settings card */}
        <section className="aq-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Paramètres ROI (hypothèses)</h2>
          <form onSubmit={saveSettings} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-white/80">AOV (¢)</label>
              <input type="number" min={0} value={settingsForm.aovCents} onChange={(e) => setSettingsForm((s) => ({ ...s, aovCents: Number(e.target.value) || 0 }))} className="mt-1 w-full aq-input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/80">Taux visite (bps)</label>
              <input type="number" min={0} max={10000} value={settingsForm.visitRateBps} onChange={(e) => setSettingsForm((s) => ({ ...s, visitRateBps: Number(e.target.value) || 0 }))} className="mt-1 w-full aq-input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/80">Taux lead (bps)</label>
              <input type="number" min={0} max={10000} value={settingsForm.leadRateBps} onChange={(e) => setSettingsForm((s) => ({ ...s, leadRateBps: Number(e.target.value) || 0 }))} className="mt-1 w-full aq-input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/80">Taux achat (bps)</label>
              <input type="number" min={0} max={10000} value={settingsForm.purchaseRateBps} onChange={(e) => setSettingsForm((s) => ({ ...s, purchaseRateBps: Number(e.target.value) || 0 }))} className="mt-1 w-full aq-input" />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <button type="submit" disabled={savingSettings} className="rounded-xl bg-[rgb(var(--aq-primary))] text-white font-semibold py-2 px-4 text-sm hover:opacity-95 disabled:opacity-60">
                {savingSettings ? 'Enregistrement…' : 'Enregistrer les hypothèses'}
              </button>
            </div>
          </form>
        </section>
          </>
        )}
      </div>
    </main>
  );
}
