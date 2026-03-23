'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  brandMe,
  brandStats,
  brandBudgetTopupPreview,
  brandBudgetTopupConfirm,
  trackScreenView,
  type TopupPreviewDenomination,
} from '@/lib/api';
import { BrandTopNav } from '@/components/BrandTopNav';

const ALLOWED_VALUES_CENTS = [1000, 2000, 5000]; // 10$, 20$, 50$ (ordre affichage)

function computeProposal(amountCents: number): TopupPreviewDenomination[] {
  const n20 = Math.floor(amountCents / 2000);
  const rest = amountCents - n20 * 2000;
  const n10 = Math.floor(rest / 1000);
  const remainder = rest - n10 * 1000;
  const out: TopupPreviewDenomination[] = [
    { valueCents: 2000, quantity: n20 },
    { valueCents: 1000, quantity: n10 },
  ];
  const q50 = Math.floor(remainder / 5000);
  if (q50 > 0) out.push({ valueCents: 5000, quantity: q50 });
  return out.filter((d) => d.quantity > 0);
}

export default function BrandHomePage() {
  const [loading, setLoading] = useState(false);
  const [me, setMe] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositOk, setDepositOk] = useState<string | null>(null);
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [topupAmountCents, setTopupAmountCents] = useState(0);
  const [topupDenoms, setTopupDenoms] = useState<TopupPreviewDenomination[]>([]);
  const [topupLoading, setTopupLoading] = useState(false);
  const [topupConfirming, setTopupConfirming] = useState(false);

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const [m, s] = await Promise.all([brandMe(), brandStats()]);
      setMe(m);
      setStats(s);
    } catch (e: any) {
      setErr(e?.message || 'Impossible de charger le dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    trackScreenView('brand_home');
  }, []);

  const openTopupModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const dollars = Number(depositAmount?.replace(',', '.'));
    if (!Number.isFinite(dollars) || dollars <= 0) {
      setErr('Indiquez un montant valide en $ (ex: 50)');
      return;
    }
    const amountCents = Math.round(dollars * 100);
    setTopupLoading(true);
    setErr(null);
    setDepositOk(null);
    try {
      const preview = await brandBudgetTopupPreview(amountCents);
      setTopupAmountCents(preview.amountCents);
      const fromApi = preview.denominations.length > 0 ? preview.denominations : computeProposal(amountCents);
      const merged = ALLOWED_VALUES_CENTS.map((valueCents) => ({
        valueCents,
        quantity: fromApi.find((d) => d.valueCents === valueCents)?.quantity ?? 0,
      }));
      setTopupDenoms(merged);
      setShowTopupModal(true);
    } catch (e: any) {
      setErr(e?.message || 'Impossible de préparer la recharge');
    } finally {
      setTopupLoading(false);
    }
  };

  const recalcProposal = () => {
    setTopupDenoms(computeProposal(topupAmountCents));
  };

  const updateDenomQty = (index: number, delta: number) => {
    setTopupDenoms((prev) => {
      const next = prev.map((d, i) =>
        i === index ? { ...d, quantity: Math.max(0, d.quantity + delta) } : d,
      );
      return next.filter((d) => d.quantity > 0).length > 0 ? next : prev;
    });
  };

  const totalCentsFromDenoms = topupDenoms.reduce((s, d) => s + d.valueCents * d.quantity, 0);
  const diffCents = topupAmountCents - totalCentsFromDenoms;
  const hasPositiveQty = topupDenoms.some((d) => d.quantity > 0);
  const canConfirm = diffCents === 0 && hasPositiveQty;

  const onConfirmTopup = async () => {
    if (!canConfirm) return;
    const payload = topupDenoms.filter((d) => d.quantity > 0);
    setTopupConfirming(true);
    setErr(null);
    try {
      await brandBudgetTopupConfirm(topupAmountCents, payload);
      setDepositOk('Recharge confirmée. Les cartes cadeaux sont maintenant disponibles dans la boutique.');
      setDepositAmount('');
      setShowTopupModal(false);
      await load();
    } catch (e: any) {
      setErr(e?.message || 'Confirmation impossible');
    } finally {
      setTopupConfirming(false);
    }
  };

  const brandName = me?.brand?.name || 'Ma marque';
  const subscriptionStatus = String(me?.brand?.subscriptionStatus || '').toUpperCase();
  const trialEndsAt = me?.brand?.trialEndsAt ? new Date(me.brand.trialEndsAt as string) : null;
  const trialExpired = subscriptionStatus === 'TRIALING' && trialEndsAt ? trialEndsAt.getTime() < Date.now() : false;
  const isSubscriptionActive = subscriptionStatus === 'ACTIVE' || (subscriptionStatus === 'TRIALING' && !trialExpired);
  const subscriptionLabel =
    subscriptionStatus === 'ACTIVE'
      ? 'Abonnement actif'
      : subscriptionStatus === 'TRIALING'
        ? trialExpired
          ? 'Essai expiré'
          : 'Essai en cours'
        : 'Abonnement requis';
  const subscriptionBadgeClass = isSubscriptionActive
    ? 'aq-badge-success'
    : trialExpired
      ? 'aq-badge-danger'
      : 'aq-badge-warning';
  const budgetCents = me?.budget?.remainingCents ?? me?.budget?.availableCents ?? 0;
  const budget = (budgetCents / 100).toFixed(2);

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-3 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <img src="/aqera-logo.png" alt="AQERA" className="h-9 w-9 rounded-xl border border-slate-200 object-contain bg-slate-50 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-slate-500">AQERA</div>
              <div className="text-lg font-bold text-slate-900">Espace Marque · {brandName}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button onClick={load} className="aq-btn text-slate-700" disabled={loading} type="button">{loading ? 'Chargement…' : 'Rafraîchir'}</button>
            <Link href="/billing" className="aq-btn-primary">Gérer l'abonnement</Link>
            <BrandTopNav activePath="/brand" />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl p-6">
        {me?.brand && !me.brand.logoUrl ? (
          <div className="mb-4 aq-alert-warning">
            Ajoutez votre <strong>logo</strong> dans <Link href="/brand/settings" className="underline font-semibold">Paramètres</Link> : il sera utilisé comme icône pour toutes vos missions et cartes cadeaux côté application mobile.
          </div>
        ) : null}
        {err ? <div className="mb-4 aq-alert-error">{err}</div> : null}

        {stats?.lowBudget ? (
          <div className="mb-4 aq-alert-warning">
            ⚠️ Budget faible : il vous reste <b>{((stats.budget?.remainingCents ?? stats.budget?.availableCents ?? 0) / 100).toFixed(2)} $</b>. Pensez à recharger votre budget pour garder des missions actives.
          </div>
        ) : null}

        <div className="mb-4 flex items-center gap-2 flex-wrap">
          <span className={subscriptionBadgeClass}>{subscriptionLabel}</span>
          {trialEndsAt && subscriptionStatus === 'TRIALING' && !trialExpired ? (
            <span className="text-xs text-slate-500">
              Fin d'essai: {trialEndsAt.toLocaleDateString('fr-CA')}
            </span>
          ) : null}
          {!isSubscriptionActive ? (
            <Link href="/billing" className="text-sm font-semibold text-[rgb(var(--aq-accent))] hover:underline">
              Gérer l'abonnement
            </Link>
          ) : null}
        </div>

        <section className="mb-8 aq-card p-6">
          <h2 className="text-lg font-bold text-slate-900">Recharger le budget</h2>
          <p className="text-sm text-slate-500 mt-1">Ajoutez du budget pour financer vos missions (récompenses utilisateurs).</p>
          {depositOk ? <div className="mt-4 aq-alert-success">{depositOk}</div> : null}
          <form onSubmit={openTopupModal} className="mt-4 flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Montant (CAD $)</label>
              <input type="text" inputMode="decimal" placeholder="Ex: 50" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} className="aq-input mt-1.5 w-32" />
            </div>
            <button type="submit" disabled={topupLoading || !depositAmount.trim()} className="aq-btn-primary">{topupLoading ? 'Préparation…' : 'Recharger'}</button>
          </form>
        </section>

        {showTopupModal ? (
          <TopupModal
            amountCents={topupAmountCents}
            denominations={topupDenoms}
            onUpdateDenoms={setTopupDenoms}
            totalCentsFromDenoms={totalCentsFromDenoms}
            diffCents={diffCents}
            canConfirm={canConfirm}
            confirming={topupConfirming}
            onRecalc={recalcProposal}
            onConfirm={onConfirmTopup}
            onClose={() => setShowTopupModal(false)}
          />
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card title="Budget restant" value={`${budget} $`} hint="Budget de la marque" />
          <Card title="Missions actives" value={String(stats?.activeMissions ?? 0)} hint="Actives et non épuisées" />
          <Card title="Utilisateurs engagés (30j)" value={String(stats?.engagedUsers30d ?? 0)} hint="Utilisateurs uniques" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card title="En attente" value={String(stats?.attempts30d?.pending ?? 0)} />
          <Card title="Approuvées" value={String(stats?.attempts30d?.approved ?? 0)} />
          <Card title="Rejetées" value={String(stats?.attempts30d?.rejected ?? 0)} />
        </div>
      </div>
    </main>
  );
}

function TopupModal(props: {
  amountCents: number;
  denominations: TopupPreviewDenomination[];
  onUpdateDenoms: (d: TopupPreviewDenomination[]) => void;
  totalCentsFromDenoms: number;
  diffCents: number;
  canConfirm: boolean;
  confirming: boolean;
  onRecalc: () => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { amountCents, denominations, onUpdateDenoms, totalCentsFromDenoms, diffCents, canConfirm, confirming, onRecalc, onConfirm, onClose } = props;
  const valueLabels: Record<number, string> = { 1000: '10', 2000: '20', 5000: '50' };
  const rows = ALLOWED_VALUES_CENTS.map((valueCents) => ({
    valueCents,
    quantity: denominations.find((d) => d.valueCents === valueCents)?.quantity ?? 0,
  }));

  const updateQty = (valueCents: number, delta: number) => {
    const newDenoms = rows.map((r) =>
      r.valueCents === valueCents ? { valueCents: r.valueCents, quantity: Math.max(0, r.quantity + delta) } : r,
    );
    onUpdateDenoms(newDenoms.map((d) => ({ valueCents: d.valueCents, quantity: d.quantity })));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="aq-card max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-bold text-slate-900">Préparer la recharge</h3>
        <p className="mt-1 text-sm text-slate-500">Montant total : {(amountCents / 100).toFixed(2)} $</p>
        <p className="mt-3 text-sm font-semibold text-slate-700">Proposition de répartition</p>
        <ul className="mt-2 space-y-2">
          {rows.map((r) => (
            <li key={r.valueCents} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-2.5 bg-slate-50">
              <span className="font-medium text-slate-900">Carte {valueLabels[r.valueCents] ?? r.valueCents / 100} $</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => updateQty(r.valueCents, -1)} className="aq-btn w-8 h-8 p-0 rounded-lg font-bold" aria-label="Diminuer">−</button>
                <span className="w-8 text-center font-mono text-sm text-slate-900">{r.quantity}</span>
                <button type="button" onClick={() => updateQty(r.valueCents, 1)} className="aq-btn w-8 h-8 p-0 rounded-lg font-bold" aria-label="Augmenter">+</button>
              </div>
              <span className="text-sm text-slate-400 w-full md:w-auto">{(r.quantity * r.valueCents / 100).toFixed(2)} $</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          <p>Total cartes : {(totalCentsFromDenoms / 100).toFixed(2)} $</p>
          <p className={diffCents !== 0 ? 'text-red-400 font-semibold' : 'text-slate-500'}>
            Différence : {(diffCents / 100).toFixed(2)} $
            {diffCents !== 0 ? ' — Ajustez les quantités pour confirmer.' : ''}
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={onRecalc} className="aq-btn">Modifier automatiquement</button>
          <button type="button" onClick={onClose} className="aq-btn">Annuler</button>
          <button type="button" onClick={onConfirm} disabled={!canConfirm || confirming} className="aq-btn-primary">
            {confirming ? 'Confirmation…' : 'Confirmer et recharger'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Card(props: { title: string; value: string; hint?: string }) {
  return (
    <div className="aq-stat-card">
      <div className="text-sm font-medium text-slate-500">{props.title}</div>
      <div className="mt-2 text-2xl font-bold text-slate-900">{props.value}</div>
      {props.hint ? <div className="mt-1 text-xs text-slate-400">{props.hint}</div> : null}
    </div>
  );
}
