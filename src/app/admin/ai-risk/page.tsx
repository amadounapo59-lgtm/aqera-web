'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import {
  adminGetRiskUsers,
  adminAiRiskSummary,
  adminAiRiskUser,
  trackScreenView,
  type RiskUserItem,
  type AiRiskSummaryResponse,
  type AiRiskUserResponse,
} from '@/lib/api';

const ADMIN_NAV = [
  { href: '/admin', label: "Vue d'ensemble" },
  { href: '/admin/attempts', label: 'Approvals' },
  { href: '/admin/missions', label: 'Campagne marque à approuver' },
  { href: '/admin/brands', label: 'Comptes marque' },
  { href: '/admin/applications', label: 'Demandes marques' },
  { href: '/admin/platform', label: 'Budget AQERA' },
  { href: '/admin/analytics', label: 'Analytics KPI' },
  { href: '/admin/ai-risk', label: 'AI Risk Monitor' },
];

export default function AdminAiRiskPage() {
  const [riskUsers, setRiskUsers] = useState<RiskUserItem[]>([]);
  const [aiSummary, setAiSummary] = useState<AiRiskSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [userAiResult, setUserAiResult] = useState<AiRiskUserResponse | null>(null);
  const [userAiLoading, setUserAiLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminGetRiskUsers(50);
      setRiskUsers(res.users ?? []);
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de charger les utilisateurs à risque');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    trackScreenView('admin_ai_risk');
  }, []);

  const onFetchSummary = async () => {
    setSummaryLoading(true);
    setError(null);
    try {
      const data = await adminAiRiskSummary(20);
      setAiSummary(data);
    } catch (e: any) {
      setError(e?.message ?? 'Erreur résumé IA');
    } finally {
      setSummaryLoading(false);
    }
  };

  const onFetchUserAi = async (userId: number) => {
    setSelectedUserId(userId);
    setUserAiLoading(true);
    setUserAiResult(null);
    try {
      const data = await adminAiRiskUser(userId);
      setUserAiResult(data);
    } catch (e: any) {
      setError(e?.message ?? 'Erreur explication IA');
    } finally {
      setUserAiLoading(false);
    }
  };

  const filteredUsers = userSearch.trim()
    ? riskUsers.filter(
        (u) =>
          String(u.userId).includes(userSearch.trim()) ||
          (u.email || '').toLowerCase().includes(userSearch.trim().toLowerCase()),
      )
    : riskUsers;

  return (
    <AppShell allowRoles={['ADMIN']} title="AI Risk Monitor" nav={ADMIN_NAV}>
      <div className="p-4 md:p-6">
        <div className="mb-6">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
          >
            ← Retour dashboard
          </Link>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">AI Risk Monitor</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Résumé et explications IA sur les utilisateurs à risque. Suggestions uniquement (pas d&apos;action automatique).
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6 flex gap-4">
          <button
            type="button"
            onClick={onFetchSummary}
            disabled={summaryLoading}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {summaryLoading ? 'Chargement…' : 'Résumé IA (top risques)'}
          </button>
        </div>

        {aiSummary && (
          <div className="mt-6 aq-card p-6">
            <h2 className="text-lg font-bold text-slate-900">Résumé IA</h2>
            <p className="mt-2 text-sm text-neutral-700">{aiSummary.summary}</p>
            {aiSummary.suggestedActions?.length > 0 && (
              <ul className="mt-3 list-inside list-disc text-sm text-neutral-600">
                {aiSummary.suggestedActions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            )}
            {aiSummary.factors?.length > 0 && (
              <p className="mt-2 text-xs text-neutral-500">
                Facteurs : {aiSummary.factors.join(', ')}
              </p>
            )}
          </div>
        )}

        <div className="mt-8">
          <h2 className="text-lg font-bold text-slate-900">Utilisateurs à risque</h2>
          <input
            type="text"
            placeholder="Rechercher par ID ou email"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            className="mt-2 w-full max-w-xs rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />
          {loading ? (
            <p className="mt-4 text-sm text-neutral-500">Chargement…</p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-3 font-medium">ID</th>
                    <th className="p-3 font-medium">Email</th>
                    <th className="p-3 font-medium">Score risque</th>
                    <th className="p-3 font-medium">Submits/h</th>
                    <th className="p-3 font-medium">Taux rejet</th>
                    <th className="p-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.userId} className="border-t border-neutral-100">
                      <td className="p-3">{u.userId}</td>
                      <td className="p-3">{u.email || '—'}</td>
                      <td className="p-3">{u.riskScore}</td>
                      <td className="p-3">{u.submitsLastHour}</td>
                      <td className="p-3">{(u.rejectRate * 100).toFixed(0)}%</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => onFetchUserAi(u.userId)}
                          disabled={userAiLoading && selectedUserId === u.userId}
                          className="rounded bg-neutral-800 px-2 py-1 text-xs font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
                        >
                          Explication IA
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedUserId != null && (
            <div className="mt-6 aq-card p-6">
              <h3 className="font-bold text-slate-900">
                Explication IA — User #{selectedUserId}
              </h3>
              {userAiLoading ? (
                <p className="mt-2 text-sm text-neutral-500">Chargement…</p>
              ) : userAiResult ? (
                <>
                  <p className="mt-2 text-sm text-neutral-700">
                    {userAiResult.explanation}
                  </p>
                  {userAiResult.suggestedActions?.length > 0 && (
                    <ul className="mt-3 list-inside list-disc text-sm text-neutral-600">
                      {userAiResult.suggestedActions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  )}
                  {userAiResult.factors?.length > 0 && (
                    <p className="mt-2 text-xs text-neutral-500">
                      Facteurs : {userAiResult.factors.join(', ')}
                    </p>
                  )}
                </>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
