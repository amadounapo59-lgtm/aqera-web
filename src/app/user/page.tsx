'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { getWalletBalance, getMyPurchases } from '@/lib/api';

export default function UserPage() {
  const [balance, setBalance] = useState<number>(0);
  const [activeCount, setActiveCount] = useState(0);
  const [usedCount, setUsedCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const b = await getWalletBalance();
      setBalance(b.balanceCents ?? 0);
      const a = await getMyPurchases('ACTIVE');
      const u = await getMyPurchases('USED');
      setActiveCount(a.purchases?.length ?? 0);
      setUsedCount(u.purchases?.length ?? 0);
    } catch (e: any) {
      setErr(e?.message ?? 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const dollars = (balance / 100).toFixed(2);

  return (
    <AppShell allowRoles={['USER', 'ADMIN', 'BRAND']}>
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold">Tableau de bord</h1>
            <p className="text-sm text-neutral-500">Vue rapide de ton compte.</p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-white/10 disabled:opacity-60"
          >
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
        </div>

        {err ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</div>
        ) : null}

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="aq-card p-4">
            <div className="text-xs text-neutral-500">Cashback dispo</div>
            <div className="mt-2 text-3xl font-extrabold">{dollars} $</div>
          </div>
          <div className="aq-card p-4">
            <div className="text-xs text-neutral-500">Cartes actives</div>
            <div className="mt-2 text-3xl font-extrabold">{activeCount}</div>
          </div>
          <div className="aq-card p-4">
            <div className="text-xs text-neutral-500">Cartes utilisées</div>
            <div className="mt-2 text-3xl font-extrabold">{usedCount}</div>
          </div>
        </div>

        <div className="mt-6 aq-card p-4">
          <div className="text-sm font-semibold">Prochaines étapes MVP</div>
          <ul className="mt-2 list-disc pl-6 text-sm text-neutral-600">
            <li>Créer plus de marques (inscription + approval admin)</li>
            <li>Créer des missions côté marque</li>
            <li>Ajouter stats admin (missions, budgets, ventes cartes cadeaux)</li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
