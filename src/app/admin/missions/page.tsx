'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import {
  adminApproveMission,
  adminListMissions,
  adminRejectMission,
  type AdminMissionItem,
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

export default function AdminMissionsPage() {
  const [status, setStatus] = useState<string>('PENDING_APPROVAL');
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<AdminMissionItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [actioning, setActioning] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await adminListMissions(status);
      setItems(res.missions || []);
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
    setActioning(id);
    try {
      await adminApproveMission(id);
      await load();
    } catch (e: any) {
      alert(e?.message || 'Approbation impossible');
    } finally {
      setActioning(null);
    }
  }

  async function reject(id: number) {
    setActioning(id);
    try {
      await adminRejectMission(id);
      await load();
    } catch (e: any) {
      alert(e?.message || 'Rejet impossible');
    } finally {
      setActioning(null);
    }
  }

  return (
    <AppShell title="Campagne marque à approuver" nav={ADMIN_NAV} allowRoles={['ADMIN']}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Campagne marque à approuver</h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Les missions créées par les marques sont en attente. Approuve-les pour qu&apos;elles soient visibles côté utilisateurs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="aq-input w-auto min-w-[160px]"
          >
            <option value="PENDING_APPROVAL">En attente</option>
            <option value="ACTIVE">Approuvées (ACTIVE)</option>
            <option value="REJECTED">Refusées</option>
            <option value="PAUSED">En pause</option>
          </select>
          <button type="button" onClick={load} className="aq-btn" disabled={loading}>
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
        </div>
      </div>

      {error ? <div className="mt-4 aq-alert-error">{error}</div> : null}

      <div className="mt-6 aq-card overflow-hidden p-0">
        <div className="aq-table-header grid grid-cols-12 gap-2">
          <div className="col-span-3">Mission</div>
          <div className="col-span-2">Marque</div>
          <div className="col-span-2">Type</div>
          <div className="col-span-2">Quantité</div>
          <div className="col-span-2">Créée</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-neutral-500">Chargement...</div>
        ) : items.length === 0 ? (
          <div className="p-6 text-sm text-neutral-500">
            {status === 'PENDING_APPROVAL'
              ? 'Aucune mission en attente d\'approbation.'
              : `Aucune mission avec le statut "${status}".`}
          </div>
        ) : (
          items.map((m) => (
            <div key={m.id} className="aq-table-row grid grid-cols-12 gap-2">
              <div className="col-span-3">
                <div className="font-semibold text-slate-900">{m.title}</div>
                <div className="text-xs text-neutral-500 truncate max-w-[200px]" title={m.actionUrl}>
                  {m.actionUrl}
                </div>
              </div>
              <div className="col-span-2 text-neutral-600">{m.brand?.name ?? '—'}</div>
              <div className="col-span-2 text-neutral-600">{m.missionType?.label ?? m.missionType?.code ?? '—'}</div>
              <div className="col-span-2 text-neutral-600">
                {m.quantityRemaining} / {m.quantityTotal}
              </div>
              <div className="col-span-2 text-xs text-neutral-500">{new Date(m.createdAt).toLocaleString()}</div>
              <div className="col-span-1 flex justify-end gap-1">
                {status === 'PENDING_APPROVAL' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => approve(m.id)}
                      disabled={actioning === m.id}
                      className="rounded-xl bg-emerald-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-50"
                    >
                      {actioning === m.id ? '…' : 'Approuver'}
                    </button>
                    <button
                      type="button"
                      onClick={() => reject(m.id)}
                      disabled={actioning === m.id}
                      className="aq-btn !py-1.5 !text-xs"
                    >
                      Refuser
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-neutral-500">{m.status}</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}
