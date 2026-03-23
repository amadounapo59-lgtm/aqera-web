'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import { redeemGiftCardByCode } from '@/lib/api';

const BRAND_NAV = [
  { href: '/brand', label: 'Tableau de bord' },
  { href: '/brand/missions', label: 'Missions' },
  { href: '/brand/campaigns', label: 'Campaigns' },
  { href: '/brand/analytics', label: 'Analytics & ROI' },
  { href: '/brand/ai-campaign', label: 'AI Campaign Builder' },
  { href: '/brand/staff', label: 'Employés' },
  { href: '/brand/redeem', label: 'Valider une carte cadeau' },
  { href: '/brand/settings', label: 'Paramètres' },
];

export default function BrandRedeemPage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const onRedeem = async () => {
    const c = code.trim();
    if (!c) return;
    setError(null);
    setLoading(true);
    try {
      const r = await redeemGiftCardByCode(c);
      setResult(r);
      setCode('');
    } catch (e: any) {
      setError(e?.message ?? 'Redeem impossible');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell allowRoles={['BRAND', 'BRAND_OWNER', 'BRAND_STAFF']} title="Valider une carte" nav={BRAND_NAV}>
      <div className="max-w-xl space-y-3">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/brand"
            className="inline-flex items-center gap-1 rounded-lg border aq-btn"
          >
            ← Retour au dashboard
          </Link>
        </div>
        <div className="aq-card p-4">
          <div className="font-semibold text-slate-900">Valider une carte cadeau</div>
          <div className="text-sm text-slate-500">Saisis le code AQERA-XXXX et valide la carte.</div>

          <div className="mt-3 flex gap-2">
            <input
              className="aq-input w-full"
              placeholder="AQERA-XXXXXXXX"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
            <button
              className="aq-btn-primary disabled:opacity-50"
              onClick={onRedeem}
              disabled={loading || !code.trim()}
            >
              {loading ? '...' : 'Valider'}
            </button>
          </div>

          {error ? <div className="mt-3 text-sm text-red-400">{error}</div> : null}
        </div>

        {result ? (
          <div className="aq-alert-success p-4">
            <div className="font-semibold">Carte validée ✅</div>
            <p className="mt-1 text-sm mt-1">
              {result.message ?? 'La carte a bien été validée.'}
              {result.purchase ? (
                <>
                  {' '}
                  — {result.purchase.brandName ?? 'Marque'} • {(result.purchase.valueCents / 100).toFixed(2)} $
                </>
              ) : null}
            </p>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
