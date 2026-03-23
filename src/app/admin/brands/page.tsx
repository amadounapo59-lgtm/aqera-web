'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import {
  adminListBrands,
  adminSuspendBrand,
  adminDeleteBrand,
  adminReactivateBrand,
  imageUrl,
  type AdminBrandItem,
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

export default function AdminBrandsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState<AdminBrandItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [actioning, setActioning] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await adminListBrands(statusFilter || undefined);
      setBrands(res.brands || []);
    } catch (e: any) {
      setError(e?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  async function suspend(b: AdminBrandItem) {
    setActioning(b.id);
    setMessage(null);
    try {
      await adminSuspendBrand(b.id);
      setMessage('Marque suspendue.');
      await load();
    } catch (e: any) {
      setError(e?.message || 'Action impossible');
    } finally {
      setActioning(null);
    }
  }

  async function remove(b: AdminBrandItem) {
    if (!confirm(`Supprimer le compte marque "${b.name}" ? Les utilisateurs liés ne pourront plus se connecter.`)) return;
    setActioning(b.id);
    setMessage(null);
    try {
      await adminDeleteBrand(b.id);
      setMessage('Compte marque supprimé.');
      await load();
    } catch (e: any) {
      setError(e?.message || 'Action impossible');
    } finally {
      setActioning(null);
    }
  }

  async function reactivate(b: AdminBrandItem) {
    setActioning(b.id);
    setMessage(null);
    try {
      await adminReactivateBrand(b.id);
      setMessage('Marque réactivée.');
      await load();
    } catch (e: any) {
      setError(e?.message || 'Action impossible');
    } finally {
      setActioning(null);
    }
  }

  return (
    <AppShell title="Comptes marque" nav={ADMIN_NAV} allowRoles={['ADMIN']}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Comptes marque</h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Suspendre ou supprimer un compte marque. Suspendu = la marque ne peut plus se connecter ni utiliser l&apos;API. Supprimé = statut DELETED + mots de passe des utilisateurs liés effacés.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          >
            <option value="">Toutes</option>
            <option value="ACTIVE">Actives</option>
            <option value="SUSPENDED">Suspendues</option>
            <option value="DELETED">Supprimées</option>
          </select>
          <button type="button" onClick={load} disabled={loading} className="rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-60">
            Rafraîchir
          </button>
        </div>
      </div>

      {message ? (
        <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</div>
      ) : null}
      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      ) : null}

      {loading ? (
        <div className="mt-6 text-sm text-neutral-500">Chargement…</div>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse rounded-xl border border-slate-200">
            <thead>
              <tr className="bg-slate-50 text-left text-sm font-semibold text-slate-700">
                <th className="border-b border-slate-200 p-3">Marque</th>
                <th className="border-b border-slate-200 p-3">Statut</th>
                <th className="border-b border-slate-200 p-3">Utilisateurs</th>
                <th className="border-b border-slate-200 p-3">Missions / Cartes</th>
                <th className="border-b border-slate-200 p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {brands.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-sm text-neutral-500">
                    Aucune marque trouvée.
                  </td>
                </tr>
              ) : (
                brands.map((b) => (
                  <tr key={b.id} className="border-b border-neutral-100 last:border-0">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        {b.logoUrl ? (
                          <img src={imageUrl(b.logoUrl)} alt="" className="h-8 w-8 rounded-lg object-contain bg-neutral-100" />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-200 text-xs font-bold text-neutral-500">?</span>
                        )}
                        <div>
                          <div className="font-medium">{b.name}</div>
                          <div className="text-xs text-neutral-500 font-mono">{b.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          b.status === 'ACTIVE'
                            ? 'bg-green-100 text-green-800'
                            : b.status === 'SUSPENDED'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-neutral-200 text-neutral-600'
                        }`}
                      >
                        {b.status === 'ACTIVE' ? 'Active' : b.status === 'SUSPENDED' ? 'Suspendue' : 'Supprimée'}
                      </span>
                    </td>
                    <td className="p-3 text-sm">
                      {b.users?.length ? b.users.map((u) => <div key={u.id}>{u.email}</div>) : '—'}
                    </td>
                    <td className="p-3 text-sm text-neutral-600">
                      {b.missionsCount} missions · {b.giftCardsCount} cartes
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        {b.status === 'ACTIVE' && (
                          <>
                            <button
                              type="button"
                              onClick={() => suspend(b)}
                              disabled={actioning !== null}
                              className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                            >
                              {actioning === b.id ? '…' : 'Suspendre'}
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(b)}
                              disabled={actioning !== null}
                              className="rounded-lg border border-red-300 bg-red-50 px-2 py-1 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
                            >
                              {actioning === b.id ? '…' : 'Supprimer'}
                            </button>
                          </>
                        )}
                        {(b.status === 'SUSPENDED' || b.status === 'DELETED') && (
                          <button
                            type="button"
                            onClick={() => reactivate(b)}
                            disabled={actioning !== null}
                            className="rounded-lg border border-green-300 bg-green-50 px-2 py-1 text-xs font-medium text-green-800 hover:bg-green-100 disabled:opacity-50"
                          >
                            {actioning === b.id ? '…' : 'Réactiver'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
