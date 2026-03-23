'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { brandAiCampaignBuilder, brandCreateCampaign, brandMe, trackScreenView } from '@/lib/api';
import { BrandTopNav } from '@/components/BrandTopNav';
import type { AiCampaignBuilderResponse } from '@/lib/api';

const CAMPAIGN_SIZES = [
  { value: 'LITE' as const, label: 'Lite' },
  { value: 'STANDARD' as const, label: 'Standard' },
  { value: 'BOOST' as const, label: 'Boost' },
];

/** Lien http(s) obligatoire côté API pour chaque mission — on réutilise le même pour toutes les lignes IA. */
function normalizeActionUrl(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  const clean = t.replace(/^@/, '').replace(/^\/*/, '');
  if (/^(www\.)?instagram\.com/i.test(clean) || /^(www\.)?facebook\.com/i.test(clean) || /^(www\.)?tiktok\.com/i.test(clean)) {
    return `https://${clean}`;
  }
  return `https://instagram.com/${clean}`;
}

export default function BrandAiCampaignBuilderPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiCampaignBuilderResponse | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishOk, setPublishOk] = useState<string | null>(null);

  const [objective, setObjective] = useState('');
  const [budgetCents, setBudgetCents] = useState('');
  const [durationDays, setDurationDays] = useState('7');
  const [city, setCity] = useState('');
  const [campaignSize, setCampaignSize] = useState<'LITE' | 'STANDARD' | 'BOOST'>('STANDARD');
  const [platforms, setPlatforms] = useState<string[]>(['instagram']);
  /** Utilisé pour créer les missions (même URL pour tous les types suggérés). */
  const [actionUrl, setActionUrl] = useState('');

  useEffect(() => {
    trackScreenView('brand_ai_campaign_builder');
  }, []);

  useEffect(() => {
    brandMe()
      .then((me) => {
        const ig = (me.brand as { instagram?: string | null })?.instagram;
        if (ig) setActionUrl(ig);
      })
      .catch(() => {});
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPublishOk(null);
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

  const onPublish = async () => {
    if (!result) return;
    const url = normalizeActionUrl(actionUrl);
    if (!url) {
      setError('Indique un lien Instagram / Facebook / TikTok (profil ou publication) — requis pour créer les missions.');
      return;
    }
    setPublishing(true);
    setError(null);
    setPublishOk(null);
    try {
      const days = durationDays.trim() ? Math.max(1, parseInt(durationDays, 10)) : 7;
      const res = await brandCreateCampaign({
        name: result.campaignName,
        objective: objective.trim() || undefined,
        durationDays: days,
        platforms: platforms.length ? platforms : ['instagram'],
        items: result.recommendedMissions.map((m) => ({
          type: m.type,
          quantity: m.quantity,
          actionUrl: url,
          title: m.title,
          description: m.description,
        })),
      });
      setPublishOk(`Campagne « ${res.campaign.name} » créée.`);
      router.push(`/brand/campaigns/${res.campaign.id}/roi?created=1`);
    } catch (e: any) {
      setError(e?.message ?? 'Création / diffusion impossible (budget ou validation).');
    } finally {
      setPublishing(false);
    }
  };

  const togglePlatform = (p: string) => {
    setPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-3 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/aqera-logo.png"
              alt="AQERA"
              className="h-9 w-9 rounded-xl border border-slate-200 object-contain bg-slate-50 shrink-0"
            />
            <div>
              <div className="text-xs font-semibold text-slate-500">AQERA</div>
              <div className="text-lg font-bold text-slate-900">AI Campaign Builder</div>
            </div>
          </div>
          <BrandTopNav activePath="/brand/ai-campaign" />
        </div>
      </header>

      <div className="mx-auto max-w-6xl p-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">AI Campaign Builder</h1>
        <p className="text-sm text-slate-500 mb-6">
          Décrivez votre objectif et votre budget pour obtenir une proposition de campagne générée par l’IA, puis créez-la en un clic.
        </p>

        {error ? <div className="mb-4 aq-alert-error">{error}</div> : null}
        {publishOk ? <div className="mb-4 aq-alert-success">{publishOk}</div> : null}

        <form onSubmit={onSubmit} className="aq-card p-6 mb-8 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Objectif (optionnel)</label>
            <input
              type="text"
              className="aq-input"
              placeholder="Ex: Lancer un nouveau produit, augmenter la visibilité..."
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Lien social pour les missions (Instagram / Facebook / TikTok)
            </label>
            <input
              type="text"
              className="aq-input"
              placeholder="https://instagram.com/votre-marque ou collé depuis Paramètres"
              value={actionUrl}
              onChange={(e) => setActionUrl(e.target.value)}
            />
            <p className="text-xs text-slate-400 mt-1">
              Ce lien est appliqué à chaque type de mission à la création. Tu peux le préremplir depuis ton Instagram enregistré en Paramètres.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Budget (CAD $)</label>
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
              <label className="block text-sm font-semibold text-slate-700 mb-1">Durée (jours)</label>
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
            <label className="block text-sm font-semibold text-slate-700 mb-1">Ville / zone (optionnel)</label>
            <input
              type="text"
              className="aq-input"
              placeholder="Ex: Montréal"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Envergure</label>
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
            <label className="block text-sm font-semibold text-slate-700 mb-2">Plateformes</label>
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
              <h2 className="text-lg font-bold text-slate-900 mb-2">Nom suggéré</h2>
              <p className="text-slate-900 font-medium">{result.campaignName}</p>
            </div>
            <div className="aq-card p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Missions recommandées</h2>
              <ul className="space-y-2">
                {result.recommendedMissions.map((m, i) => (
                  <li key={i} className="text-slate-800 text-sm">
                    <span className="font-semibold">{m.type}</span> — Quantité: {m.quantity}
                    {m.title ? ` · ${m.title}` : ''}
                  </li>
                ))}
              </ul>
            </div>
            <div className="aq-card p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-2">Budget</h2>
              <p className="text-slate-700 text-sm">
                Coût total: {(result.budgetBreakdown.totalCostCents / 100).toFixed(2)} $ · Frais:{' '}
                {(result.budgetBreakdown.internalFeeCents / 100).toFixed(2)} $ · Total à débiter:{' '}
                {(result.budgetBreakdown.totalDebitCents / 100).toFixed(2)} $
              </p>
            </div>
            {result.notes?.length ? (
              <div className="aq-card p-6">
                <h2 className="text-lg font-bold text-slate-900 mb-2">Notes</h2>
                <ul className="list-disc list-inside text-slate-600 text-sm space-y-1">
                  {result.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="aq-card p-6 border-[rgba(120,160,255,0.35)]">
              <h2 className="text-lg font-bold text-slate-900 mb-2">Créer et diffuser</h2>
              <p className="text-sm text-slate-600 mb-4">
                Vérifie le lien social ci-dessus (formulaire), puis lance la campagne : les missions seront créées selon la proposition IA
                (selon ton budget et le statut de la marque).
              </p>
              <button
                type="button"
                onClick={onPublish}
                disabled={publishing}
                className="aq-btn-primary w-full md:w-auto"
              >
                {publishing ? 'Création en cours…' : 'Créer et diffuser la campagne'}
              </button>
              <p className="text-xs text-slate-400 mt-3">
                Tu seras redirigé vers la page <strong className="text-slate-600">ROI</strong> de la campagne. Tu peux aussi affiner depuis{' '}
                <Link href="/brand/missions" className="text-[rgb(var(--aq-accent))] hover:underline">
                  Missions
                </Link>
                .
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
