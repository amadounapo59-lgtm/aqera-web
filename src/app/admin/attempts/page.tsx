'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { adminApproveAttempt, adminListAttempts, adminRejectAttempt, type AdminAttemptItem } from '@/lib/api';

export default function AdminAttemptsPage() {
  const [status, setStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<AdminAttemptItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await adminListAttempts(status);
      setItems(res.attempts || []);
    } catch (e: any) {
      setError(e?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function approve(id: number) {
    try {
      await adminApproveAttempt(id);
      await load();
    } catch (e: any) {
      alert(e?.message || 'Approve impossible');
    }
  }

  async function reject(id: number) {
    try {
      await adminRejectAttempt(id);
      await load();
    } catch (e: any) {
      alert(e?.message || 'Reject impossible');
    }
  }

  return (
    <AppShell
      title="Approvals missions"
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
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Approvals missions</h1>
          <p className="text-sm text-slate-500 mt-0.5">Valide les missions en attente et crédite le wallet.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
            className="aq-input w-auto min-w-[120px]"
          >
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
          <button type="button" onClick={load} className="aq-btn">Rafraîchir</button>
        </div>
      </div>

      {error ? (
        <div className="mt-4 aq-alert-error">{error}</div>
      ) : null}

      <div className="mt-6 aq-card overflow-hidden p-0">
        <div className="aq-table-header grid grid-cols-12">
          <div className="col-span-3">Mission</div>
          <div className="col-span-3">Utilisateur</div>
          <div className="col-span-2">Brand</div>
          <div className="col-span-2">Créée</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Chargement...</div>
        ) : items.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">Aucune tentative.</div>
        ) : (
          items.map((a) => (
            <div key={a.id} className="aq-table-row grid grid-cols-12">
              <div className="col-span-3">
                <div className="font-semibold text-slate-900">{a.mission?.title || `Mission #${a.missionId}`}</div>
                <div className="text-xs text-slate-500">{a.mission?.missionType?.label || a.mission?.missionType?.code}</div>
              </div>
              <div className="col-span-3">
                <div className="font-medium text-slate-900">{a.user?.name || a.user?.email}</div>
                <div className="text-xs text-slate-500">{a.user?.email}</div>
              </div>
              <div className="col-span-2 text-slate-500">{a.mission?.brand?.name || '-'}</div>
              <div className="col-span-2 text-xs text-slate-500">{new Date(a.createdAt).toLocaleString()}</div>
              <div className="col-span-2 flex justify-end gap-2">
                {status === 'PENDING' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => approve(a.id)}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                    >
                      Approuver
                    </button>
                    <button
                      type="button"
                      onClick={() => reject(a.id)}
                      className="aq-btn !py-1.5 !text-xs"
                    >
                      Rejeter
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-slate-500">{a.status}</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}
