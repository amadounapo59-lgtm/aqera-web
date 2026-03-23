'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import {
  adminGetDailyMetrics,
  adminGetUserScores,
  adminGetMissionPerformance,
  adminAnalyticsRecompute,
  trackScreenView,
  type DailyMetricsItem,
  type UserScoreItem,
  type MissionPerformanceItem,
} from '@/lib/api';

const ADMIN_NAV = [
  { href: '/admin', label: "Vue d'ensemble" },
  { href: '/admin/attempts', label: 'Approvals' },
  { href: '/admin/missions', label: 'Campagne marque à approuver' },
  { href: '/admin/brands', label: 'Comptes marque' },
  { href: '/admin/applications', label: 'Demandes marques' },
  { href: '/admin/platform', label: 'Budget AQERA' },
  { href: '/admin/stats', label: 'Stats' },
  { href: '/admin/analytics', label: 'Analytics KPI' },
];

export default function AdminAnalyticsPage() {
  const [dailyMetrics, setDailyMetrics] = useState<DailyMetricsItem[]>([]);
  const [userScores, setUserScores] = useState<UserScoreItem[]>([]);
  const [missionPerf, setMissionPerf] = useState<MissionPerformanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recomputeDateKey, setRecomputeDateKey] = useState('');
  const [recomputeScores, setRecomputeScores] = useState(true);
  const [recomputePerf, setRecomputePerf] = useState(true);
  const [recomputing, setRecomputing] = useState(false);
  const [recomputeOk, setRecomputeOk] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const to = new Date();
      const from = new Date(to);
      from.setDate(from.getDate() - 14);
      const fromStr = from.toISOString().slice(0, 10);
      const toStr = to.toISOString().slice(0, 10);
      const [metricsRes, scoresRes, perfRes] = await Promise.all([
        adminGetDailyMetrics(fromStr, toStr),
        adminGetUserScores(50),
        adminGetMissionPerformance(),
      ]);
      setDailyMetrics(metricsRes.metrics ?? []);
      setUserScores(scoresRes.userScores ?? []);
      setMissionPerf(perfRes.missionPerformance ?? []);
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de charger');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    trackScreenView('admin_analytics');
  }, []);

  const onRecompute = async () => {
    setRecomputing(true);
    setRecomputeOk(null);
    try {
      const dateKey = recomputeDateKey.trim() || new Date().toISOString().slice(0, 10);
      await adminAnalyticsRecompute({
        dateKey,
        recomputeScores: recomputeScores,
        recomputePerformance: recomputePerf,
      });
      setRecomputeOk('Recalcul effectué.');
      await load();
    } catch (e: any) {
      setError(e?.message ?? 'Recalcul échoué');
    } finally {
      setRecomputing(false);
    }
  };

  return (
    <AppShell title="Analytics KPI V2/V3" nav={ADMIN_NAV} allowRoles={['ADMIN']}>
      <div className="flex flex-col gap-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h1 className="text-2xl font-bold text-slate-900">Analytics KPI V2 & V3</h1>
          <button type="button" onClick={load} disabled={loading} className="aq-btn">
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
        </div>

        {error ? <div className="aq-alert-error">{error}</div> : null}
        {recomputeOk ? <div className="aq-alert-success">{recomputeOk}</div> : null}

        {/* Recompute */}
        <section className="aq-card p-5">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Recalcul manuel</h2>
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-sm text-neutral-600">Date (YYYY-MM-DD)</span>
              <input
                type="date"
                value={recomputeDateKey}
                onChange={(e) => setRecomputeDateKey(e.target.value)}
                className="border border-neutral-300 rounded px-3 py-2"
              />
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={recomputeScores}
                onChange={(e) => setRecomputeScores(e.target.checked)}
              />
              <span className="text-sm">User scores (TrustScore)</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={recomputePerf}
                onChange={(e) => setRecomputePerf(e.target.checked)}
              />
              <span className="text-sm">Mission performance</span>
            </label>
            <button
              type="button"
              onClick={onRecompute}
              disabled={recomputing}
              className="aq-btn-primary"
            >
              {recomputing ? 'Recalcul…' : 'Lancer le recalcul'}
            </button>
          </div>
        </section>

        {/* Daily metrics KPI V2 */}
        <section className="aq-card p-5">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Métriques journalières (KPI V2)</h2>
          {dailyMetrics.length === 0 && !loading ? (
            <p className="text-neutral-500">Aucune métrique. Lancez un recalcul ou attendez des événements.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-2 pr-4">Date</th>
                    <th className="text-right py-2 px-2">DAU</th>
                    <th className="text-right py-2 px-2">Nouveaux</th>
                    <th className="text-right py-2 px-2">Submits</th>
                    <th className="text-right py-2 px-2">Approv.</th>
                    <th className="text-right py-2 px-2">Reject.</th>
                    <th className="text-right py-2 px-2">Activation 24h</th>
                    <th className="text-right py-2 px-2">Rétention D1</th>
                    <th className="text-right py-2 px-2">Rétention D7</th>
                    <th className="text-right py-2 px-2">Completion</th>
                    <th className="text-right py-2 px-2">Approval</th>
                    <th className="text-right py-2 px-2">Missions/user</th>
                    <th className="text-right py-2 px-2">Tps 1er reward (h)</th>
                  </tr>
                </thead>
                <tbody>
                  {[...dailyMetrics].reverse().map((m) => (
                    <tr key={m.dateKey} className="border-b border-neutral-100">
                      <td className="py-2 pr-4 font-medium">{m.dateKey}</td>
                      <td className="text-right px-2">{m.dau}</td>
                      <td className="text-right px-2">{m.newUsers}</td>
                      <td className="text-right px-2">{m.missionSubmits}</td>
                      <td className="text-right px-2">{m.missionApprovals}</td>
                      <td className="text-right px-2">{m.missionRejections}</td>
                      <td className="text-right px-2">{typeof m.activationRate24h === 'number' ? `${(m.activationRate24h * 100).toFixed(1)}%` : '—'}</td>
                      <td className="text-right px-2">{typeof m.retentionD1 === 'number' ? `${(m.retentionD1 * 100).toFixed(1)}%` : '—'}</td>
                      <td className="text-right px-2">{typeof m.retentionD7 === 'number' ? `${(m.retentionD7 * 100).toFixed(1)}%` : '—'}</td>
                      <td className="text-right px-2">{typeof m.completionRate === 'number' ? `${(m.completionRate * 100).toFixed(1)}%` : '—'}</td>
                      <td className="text-right px-2">{typeof m.approvalRate === 'number' ? `${(m.approvalRate * 100).toFixed(1)}%` : '—'}</td>
                      <td className="text-right px-2">{typeof m.avgMissionsPerActiveUser === 'number' ? m.avgMissionsPerActiveUser.toFixed(2) : '—'}</td>
                      <td className="text-right px-2">{typeof m.avgTimeToFirstRewardHours === 'number' ? m.avgTimeToFirstRewardHours.toFixed(2) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* User scores (TrustScore) */}
        <section className="aq-card p-5">
          <h2 className="text-lg font-bold text-slate-900 mb-4">User Scores (TrustScore KPI V3)</h2>
          {userScores.length === 0 && !loading ? (
            <p className="text-neutral-500">Aucun score. Cochez « User scores » et lancez un recalcul.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-2 pr-4">Email</th>
                    <th className="text-right py-2 px-2">TrustScore</th>
                    <th className="text-right py-2 px-2">Risque</th>
                    <th className="text-right py-2 px-2">Rejects 7j</th>
                    <th className="text-right py-2 px-2">Submits 1h</th>
                    <th className="text-right py-2 px-2">Avg time (ms)</th>
                  </tr>
                </thead>
                <tbody>
                  {userScores.map((s) => (
                    <tr key={s.userId} className="border-b border-neutral-100">
                      <td className="py-2 pr-4 font-medium">{s.email || `User #${s.userId}`}</td>
                      <td className="text-right px-2">{s.trustScore}</td>
                      <td className="text-right px-2">
                        <span
                          className={
                            s.riskLevel === 'HIGH'
                              ? 'text-red-600 font-semibold'
                              : s.riskLevel === 'LOW'
                                ? 'text-green-600'
                                : 'text-amber-600'
                          }
                        >
                          {s.riskLevel}
                        </span>
                      </td>
                      <td className="text-right px-2">{s.rejects7d}</td>
                      <td className="text-right px-2">{s.submits1h}</td>
                      <td className="text-right px-2">{s.avgTimeToSubmitMs ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Mission performance */}
        <section className="aq-card p-5">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Performance par type de mission (7j)</h2>
          {missionPerf.length === 0 && !loading ? (
            <p className="text-neutral-500">Aucune donnée. Cochez « Mission performance » et lancez un recalcul.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-2 pr-4">Type</th>
                    <th className="text-left py-2 px-2">Plateforme</th>
                    <th className="text-right py-2 px-2">Vues 7j</th>
                    <th className="text-right py-2 px-2">Submits 7j</th>
                    <th className="text-right py-2 px-2">Approv.</th>
                    <th className="text-right py-2 px-2">Reject.</th>
                    <th className="text-right py-2 px-2">Completion %</th>
                    <th className="text-right py-2 px-2">Approval %</th>
                    <th className="text-right py-2 px-2">Avg time (ms)</th>
                  </tr>
                </thead>
                <tbody>
                  {missionPerf.map((p) => (
                    <tr key={`${p.missionTypeCode}-${p.platform}`} className="border-b border-neutral-100">
                      <td className="py-2 pr-4 font-medium">{p.missionTypeCode}</td>
                      <td className="px-2">{p.platform}</td>
                      <td className="text-right px-2">{p.views7d}</td>
                      <td className="text-right px-2">{p.submits7d}</td>
                      <td className="text-right px-2">{p.approvals7d}</td>
                      <td className="text-right px-2">{p.rejections7d}</td>
                      <td className="text-right px-2">{(p.completionRate7d * 100).toFixed(1)}%</td>
                      <td className="text-right px-2">{(p.approvalRate7d * 100).toFixed(1)}%</td>
                      <td className="text-right px-2">{p.avgTimeToSubmitMs7d ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
