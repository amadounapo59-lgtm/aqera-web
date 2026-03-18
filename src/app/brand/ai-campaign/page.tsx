'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { brandAiCampaignBuilder, trackScreenView } from '@/lib/api';
import { clearAuth } from '@/lib/auth';
import type { AiCampaignBuilderResponse } from '@/lib/api';

function BrandNav() {
  const router = useRouter();
  return (
    <nav className="flex items-center gap-1 flex-wrap">
      <Link href="/brand" className="aq-nav-link">Tableau de bord</Link>
      <Link href="/brand/missions" className="aq-nav-link">Missions</Link>
      <Link href="/brand/campaigns" className="aq-nav-link">Campaigns</Link>
      <Link href="/brand/ai-campaign" className="aq-nav-link active">AI Campaign Builder</Link>
      <Link href="/brand/staff" className="aq-nav-link">Employés</Link>
      <Link href="/brand/redeem" className="aq-nav-link">Valider une carte</Link>
      <Link href="/brand/settings" className="aq-nav-link">Paramètres</Link>
      <button type="button" onClick={() => { clearAuth(); router.replace('/'); }} className="aq-btn text-red-300 hover:text-red-200">Déconnexion</button>
    </nav>
  );
}

const CAMPAIGN_SIZES = [
  { value: 'LITE' as const, label: 'Lite' },
  { value: 'STANDARD' as const, label: 'Standard' },
  { value: 'BOOST' as const, label: 'Boost' },
];

export default function BrandAiCampaignBuilderPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiCampaignBuilderResponse | null>(null);

  const [objective, setObjective] = useState('');
  const [budgetCents, setBudgetCents] = useState('');
  const [durationDays, setDurationDays] = useState('7');
  const [city, setCity] = useState('');
  const [campaignSize, setCampaignSize] = useState<'LITE' | 'STANDARD' | 'BOOST'>('STANDARD');
  const [platforms, setPlatforms] = useState<string[]>(['instagram']);

  React.useEffect(() => {
    trackScreenView('brand_ai_campaign_builder');
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await brandAiCampaignBuilder({
        objective: objective.trim() || undefined,
        budgetCents: budgetCents.trim() ? Math.round(parseFloat(budgetCents) * 100) : undefined,
        durationDays: durationDays.trim() ? parseInt(durationDays, 10) : undefined,
        city: city.trim() || undefined,
        campaignSize,
        platforms: platforms.length ? platforms : undefined,
      });
      setResult(res);
    } catch (err: any) {
      setError(err?.message ?? 'Erreur lors de la génération');
    } finally {
      setLoading(false);
    }
  };

  const togglePlatform = (p: string) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-3 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <img src="/aqera-logo.png" alt="AQERA" className="h-9 w-9 rounded-xl border border-white/10 object-contain bg-white/5 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-white/60">AQERA</div>
              <div className="text-lg font-bold text-white">AI Campaign Builder</div>
            </div>
          </div>
          <BrandNav />
        </div>
      </header>

      <div className="mx-auto max-w-6xl p-6">
        <h1 className="text-2xl font-bold text-white mb-2">AI Campaign Builder</h1>
        <p className="text-sm text-white/60 mb-6">
          Décrivez votre objectif et votre budget pour obtenir une proposition de campagne générée par l’IA.
        </p>

        {error ? <div className="mb-4 aq-alert-error">{error}</div> : null}

        <form onSubmit={onSubmit} className="aq-card p-6 mb-8 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-white/80 mb-1">Objectif (optionnel)</label>
            <input
              type="text"
              className="aq-input"
              placeholder="Ex: Lancer un nouveau produit, augmenter la visibilité..."
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-white/80 mb-1">Budget (CAD $)</label>
              <input
                type="text"
                inputMode="decimal"
                className="aq-input"
                placeholder="Ex: 100"
                value={budgetCents}
                onChange={(e) => setBudgetCents(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-white/80 mb-1">Durée (jours)</label>
              <input
                type="number"
                min={1}
                className="aq-input"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-white/80 mb-1">Ville / zone (optionnel)</label>
            <input
              type="text"
              className="aq-input"
              placeholder="Ex: Montréal"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-white/80 mb-2">Envergure</label>
            <div className="flex gap-2 flex-wrap">
              {CAMPAIGN_SIZES.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCampaignSize(value)}
                  className={campaignSize === value ? 'aq-btn-primary' : 'aq-btn'}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-white/80 mb-2">Plateformes</label>
            <div className="flex gap-2 flex-wrap">
              {['instagram', 'facebook', 'tiktok'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  className={platforms.includes(p) ? 'aq-btn-primary' : 'aq-btn'}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" disabled={loading} className="aq-btn-primary">
            {loading ? 'Génération…' : 'Générer la proposition'}
          </button>
        </form>

        {result ? (
          <div className="space-y-6">
            <div className="aq-card p-6">
              <h2 className="text-lg font-bold text-white mb-2">Nom suggéré</h2>
              <p className="text-white font-medium">{result.campaignName}</p>
            </div>
            <div className="aq-card p-6">
              <h2 className="text-lg font-bold text-white mb-4">Missions recommandées</h2>
              <ul className="space-y-2">
                {result.recommendedMissions.map((m, i) => (
                  <li key={i} className="text-white/90 text-sm">
                    <span className="font-semibold">{m.type}</span> — Quantité: {m.quantity}
                    {m.title ? ` · ${m.title}` : ''}
                  </li>
                ))}
              </ul>
            </div>
            <div className="aq-card p-6">
              <h2 className="text-lg font-bold text-white mb-2">Budget</h2>
              <p className="text-white/80 text-sm">
                Coût total: {(result.budgetBreakdown.totalCostCents / 100).toFixed(2)} $ · 
                Frais: {(result.budgetBreakdown.internalFeeCents / 100).toFixed(2)} $ · 
                Total à débiter: {(result.budgetBreakdown.totalDebitCents / 100).toFixed(2)} $
              </p>
            </div>
            {result.notes?.length ? (
              <div className="aq-card p-6">
                <h2 className="text-lg font-bold text-white mb-2">Notes</h2>
                <ul className="list-disc list-inside text-white/70 text-sm space-y-1">
                  {result.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="text-sm text-white/50">
              Créez la campagne depuis la page <Link href="/brand/missions" className="text-[rgb(var(--aq-accent))] hover:underline">Missions</Link> en reprenant les types et quantités suggérés.
            </p>
          </div>
        ) : null}
      </div>
    </main>
  );
}
