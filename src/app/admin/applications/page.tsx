'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import {
  adminApproveBrandApplication,
  adminListBrandApplications,
  adminRejectBrandApplication,
  BrandApplicationItem,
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
  { href: '/admin/ai-risk', label: 'AI Risk Monitor' },
];

export default function AdminBrandApplicationsPage() {
  const [status, setStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [items, setItems] = useState<BrandApplicationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const title = useMemo(() => {
    if (status === 'PENDING') return 'Demandes marques (en attente)';
    if (status === 'APPROVED') return 'Demandes marques (approuvées)';
    return 'Demandes marques (refusées)';
  }, [status]);

  const load = async () => {
    setLoading(true);
    try {
      const r = await adminListBrandApplications(status);
      setItems(((r as any).items || (r as any).applications || []) as any);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const approve = async (id: number) => {
    const tempPassword = window.prompt('Mot de passe temporaire à attribuer (laisser vide pour auto) :') ?? '';
    // Backend client signature only accepts applicationId; tempPassword is handled server-side.
    const res = await adminApproveBrandApplication(id);
    window.alert(
      `✅ Approuvé\n\nEmail: ${res.brandUserEmail || '(non retourné)'}\nMot de passe temporaire: ${
        res.tempPassword || '(non retourné)'
      }`,
    );
    await load();
  };

  const reject = async (id: number) => {
    const reason = window.prompt('Raison (optionnel) :') ?? '';
    // Backend client signature only accepts applicationId.
    await adminRejectBrandApplication(id);
    await load();
  };

  return (
    <AppShell title="Demandes marques" nav={ADMIN_NAV} allowRoles={['ADMIN']}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Ici tu reçois les demandes “Marque partenaire” (email + infos établissement), puis tu approuves/refuses.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={load}
            className="aq-btn"
            disabled={loading}
            type="button"
          >
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        {(['PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
          <button
            key={st}
            onClick={() => setStatus(st)}
            type="button"
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${status === st ? 'aq-btn-primary !rounded-full' : 'aq-btn !rounded-full'}`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="mt-6 aq-card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left p-3 text-neutral-600 font-semibold">Marque</th>
              <th className="text-left p-3 text-neutral-600 font-semibold">Contact</th>
              <th className="text-left p-3 text-neutral-600 font-semibold">Ville</th>
              <th className="text-left p-3 text-neutral-600 font-semibold">Statut</th>
              <th className="text-right p-3 text-neutral-600 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-neutral-500">
                  Aucune demande.
                </td>
              </tr>
            ) : (
              items.map((it) => (
                <tr key={it.id} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="p-3">
                    <div className="font-semibold text-slate-900">{(it as any).brandName ?? (it as any).businessName ?? "—"}</div>
                    <div className="text-xs text-neutral-500">{(it as any).category ?? (it as any).notes ?? '—'}</div>
                  </td>
                  <td className="p-3">
                    <div className="text-slate-900">{it.contactName || '—'}</div>
                    <div className="text-xs text-neutral-500">{(it as any).contactEmail ?? (it as any).email ?? "—"}</div>
                    <div className="text-xs text-neutral-500">{it.phone || '—'}</div>
                  </td>
                  <td className="p-3 text-neutral-600">{it.city || '—'}</td>
                  <td className="p-3 text-neutral-600">{it.status}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      {status === 'PENDING' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => approve(it.id)}
                            className="rounded-xl bg-emerald-600 px-3 py-2 text-white text-sm font-semibold hover:bg-emerald-700 transition"
                          >
                            Approuver
                          </button>
                          <button
                            type="button"
                            onClick={() => reject(it.id)}
                            className="aq-btn !py-2 !text-sm"
                          >
                            Refuser
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => window.alert(it.description || '—')}
                          className="aq-btn !py-2 !text-sm"
                        >
                          Détails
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
    </AppShell>
  );
}
