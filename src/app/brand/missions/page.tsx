'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  brandCreateCampaign,
  brandListMissions,
  brandSetMissionStatus,
  brandMe,
  trackScreenView,
  type BrandMissionItem,
  type CreateCampaignItem,
} from '@/lib/api';
import { BrandTopNav } from '@/components/BrandTopNav';

const BRAND_COST_CENTS: Record<string, number> = {
  LIKE: 30, FOLLOW: 60, COMMENT: 90, STORY: 160, POST: 310, UGC_VIDEO: 310,
};

const CAMPAIGN_TYPES = ['FOLLOW', 'LIKE', 'COMMENT', 'STORY', 'POST'] as const;

const PACK_VISIBILITE: CreateCampaignItem[] = [
  { type: 'FOLLOW', quantity: 100, actionUrl: '', title: '', description: '' },
  { type: 'LIKE', quantity: 200, actionUrl: '', title: '', description: '' },
];
const PACK_ENGAGEMENT: CreateCampaignItem[] = [
  { type: 'COMMENT', quantity: 60, actionUrl: '', title: '', description: '' },
  { type: 'STORY', quantity: 40, actionUrl: '', title: '', description: '' },
  { type: 'LIKE', quantity: 120, actionUrl: '', title: '', description: '' },
];
const PACK_MIXTE: CreateCampaignItem[] = [
  { type: 'FOLLOW', quantity: 100, actionUrl: '', title: '', description: '' },
  { type: 'LIKE', quantity: 150, actionUrl: '', title: '', description: '' },
  { type: 'COMMENT', quantity: 50, actionUrl: '', title: '', description: '' },
];

export default function BrandMissionsPage() {
  const [loading, setLoading] = useState(false);
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);
  const [items, setItems] = useState<BrandMissionItem[]>([]);
  const [budgetAvailableCents, setBudgetAvailableCents] = useState<number | null>(null);

  const [campaignName, setCampaignName] = useState('');
  const [campaignDurationDays, setCampaignDurationDays] = useState(7);
  const [campaignPlatforms, setCampaignPlatforms] = useState<string[]>(['instagram']);
  const [campaignItems, setCampaignItems] = useState<CreateCampaignItem[]>([
    { type: 'FOLLOW', quantity: 20, actionUrl: '', title: '', description: '' },
    { type: 'LIKE', quantity: 50, actionUrl: '', title: '', description: '' },
  ]);

  const campaignTotalCostCents = useMemo(() => {
    return campaignItems.reduce((sum, it) => sum + (BRAND_COST_CENTS[it.type] ?? 0) * (it.quantity || 0), 0);
  }, [campaignItems]);
  const campaignInternalFeeCents = campaignItems.length * 10;
  const campaignTotalDebitCents = campaignTotalCostCents + campaignInternalFeeCents;
  const canCreateCampaign =
    campaignName.trim().length > 0 &&
    campaignDurationDays >= 1 &&
    campaignItems.every((it) => it.type && (it.quantity ?? 0) > 0 && (it.actionUrl ?? '').trim().length > 0);
  const canAffordCampaign = budgetAvailableCents === null || campaignTotalDebitCents <= budgetAvailableCents;

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [missionsRes, meRes] = await Promise.all([
        brandListMissions(),
        brandMe().catch(() => null),
      ]);
      setItems(missionsRes.missions ?? []);
      // Budget type on the client may only guarantee `remainingCents`; keep a safe fallback.
      const remaining = (meRes as any)?.budget?.remainingCents ?? (meRes as any)?.budget?.availableCents;
      setBudgetAvailableCents(remaining != null ? remaining : null);
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de charger les missions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    trackScreenView('brand_missions');
  }, []);

  const onToggle = async (m: BrandMissionItem) => {
    const next = m.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      await brandSetMissionStatus(m.id, next);
      await load();
    } catch (e: any) {
      setError(e?.message ?? 'Mise à jour impossible');
    }
  };

  const onCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateCampaign || !canAffordCampaign) return;
    setCreatingCampaign(true);
    setError(null);
    try {
      const res = await brandCreateCampaign({
        name: campaignName.trim(),
        durationDays: campaignDurationDays,
        platforms: campaignPlatforms.length ? campaignPlatforms : undefined,
        items: campaignItems.map((it) => ({
          type: it.type,
          quantity: Number(it.quantity) || 0,
          actionUrl: (it.actionUrl ?? '').trim(),
          title: (it.title ?? '').trim() || undefined,
          description: (it.description ?? '').trim() || undefined,
        })),
      });
      setCampaignName('');
      setCampaignItems([
        { type: 'FOLLOW', quantity: 20, actionUrl: '', title: '', description: '' },
        { type: 'LIKE', quantity: 50, actionUrl: '', title: '', description: '' },
      ]);
      await load();
      setFormOk(
        'Campagne diffusée avec succès. Les missions sont maintenant visibles par les utilisateurs.',
      );
      setTimeout(() => setFormOk(null), 8000);
    } catch (e: any) {
      setError(e?.message ?? 'Création de campagne impossible');
    } finally {
      setCreatingCampaign(false);
    }
  };

  const addCampaignItem = () => {
    setCampaignItems((prev) => [...prev, { type: 'FOLLOW', quantity: 10, actionUrl: '', title: '', description: '' }]);
  };
  const updateCampaignItem = (index: number, patch: Partial<CreateCampaignItem>) => {
    setCampaignItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  };
  const removeCampaignItem = (index: number) => {
    setCampaignItems((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-3 flex items-center justify-end flex-wrap gap-2">
          <button className="aq-btn" onClick={load} disabled={loading} type="button">
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
          <BrandTopNav activePath="/brand/missions" />
        </div>
      </header>
      <div className="mx-auto max-w-5xl p-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Missions (Marque)</h1>
            <p className="text-sm text-slate-500 mt-1">Crée des missions, mets-les en pause, et suis l&apos;activité.</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Link href="/brand/analytics" className="aq-btn">
              Analytics & ROI
            </Link>
            <Link href="/brand/campaigns" className="aq-btn">
              Campaigns
            </Link>
          </div>
        </div>

        {error ? (
          <div className="mt-4 aq-alert-error">{error}</div>
        ) : null}
        {formOk ? (
          <div className="mt-4 aq-alert-success">{formOk}</div>
        ) : null}

        {budgetAvailableCents !== null && (
          <div className="mt-4 aq-card-soft p-3">
            <span className="font-semibold text-slate-900">Budget disponible : </span>
            <span className="font-mono">{(budgetAvailableCents / 100).toFixed(2)} $</span>
          </div>
        )}

        <section className="mt-6 aq-card p-4">
          <h2 className="font-extrabold text-slate-900">Créer une campagne</h2>
          <p className="text-sm text-slate-500 mt-1">
            Une campagne peut contenir 1 ou plusieurs types de missions (Like, Follow, Comment, Story, Post).
          </p>
          <form onSubmit={onCreateCampaign} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field
                label="Nom de la campagne"
                value={campaignName}
                onChange={(v) => setCampaignName(v)}
                placeholder="Ex: Lancement produit X"
                required
              />
              <div>
                <label className="text-sm font-semibold text-slate-700">Durée (jours)</label>
                <input
                  type="number"
                  min={1}
                  className="mt-1 w-full aq-input"
                  value={campaignDurationDays}
                  onChange={(e) => setCampaignDurationDays(Math.max(1, parseInt(e.target.value, 10) || 1))}
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-700">Plateformes</label>
              <div className="mt-2 flex flex-wrap gap-3">
                {['instagram', 'facebook', 'tiktok'].map((p) => (
                  <label key={p} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={campaignPlatforms.includes(p)}
                      onChange={(e) => {
                        if (e.target.checked) setCampaignPlatforms((prev) => [...prev, p]);
                        else setCampaignPlatforms((prev) => prev.filter((x) => x !== p));
                      }}
                    />
                    <span className="capitalize">{p}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-semibold text-slate-700">Type | Quantité | Lien | Supprimer</label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="text-sm rounded aq-btn text-sm py-1.5 px-2" onClick={() => setCampaignItems([...PACK_VISIBILITE])}>
                    Pack Visibilité (FOLLOW + LIKE)
                  </button>
                  <button type="button" className="text-sm rounded aq-btn text-sm py-1.5 px-2" onClick={() => setCampaignItems([...PACK_ENGAGEMENT])}>
                    Pack Engagement (COMMENT + STORY)
                  </button>
                  <button type="button" className="text-sm rounded aq-btn text-sm py-1.5 px-2" onClick={() => setCampaignItems([...PACK_MIXTE])}>
                    Pack Mixte (FOLLOW + LIKE + COMMENT)
                  </button>
                  <button type="button" className="text-sm rounded border px-2 py-1 font-semibold border-blue-400 bg-blue-50 text-blue-800" onClick={addCampaignItem}>
                    + Ajouter un type de mission
                  </button>
                </div>
              </div>
              <div className="mt-2 space-y-2">
                {campaignItems.map((it, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2 aq-card-soft p-3">
                    <select
                      className="rounded border px-2 py-1.5 w-28"
                      value={it.type}
                      onChange={(e) => updateCampaignItem(idx, { type: e.target.value })}
                    >
                      {CAMPAIGN_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      placeholder="Qté"
                      className="w-20 rounded border px-2 py-1.5"
                      value={it.quantity || ''}
                      onChange={(e) => updateCampaignItem(idx, { quantity: parseInt(e.target.value, 10) || 0 })}
                    />
                    <input
                      type="url"
                      placeholder="Lien (obligatoire)"
                      className="flex-1 min-w-[200px] rounded border px-2 py-1.5"
                      value={it.actionUrl || ''}
                      onChange={(e) => updateCampaignItem(idx, { actionUrl: e.target.value })}
                    />
                    <button type="button" className="text-red-600 px-2" onClick={() => removeCampaignItem(idx)} title="Supprimer">
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="aq-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-sm font-semibold text-slate-700">Total coût missions : </span>
                  <span className="font-mono">{(campaignTotalCostCents / 100).toFixed(2)} $</span>
                </div>
                <div>
                  <span className="text-sm font-semibold text-slate-700">Frais système (0,10 $/type) : </span>
                  <span className="font-mono">{(campaignInternalFeeCents / 100).toFixed(2)} $</span>
                </div>
                <div>
                  <span className="text-sm font-semibold text-slate-700">Total à débiter : </span>
                  <span className="font-mono font-bold">{((campaignTotalCostCents + campaignInternalFeeCents) / 100).toFixed(2)} $</span>
                </div>
                <button
                  type="submit"
                  disabled={!canCreateCampaign || creatingCampaign || !canAffordCampaign}
                  className="aq-btn disabled:opacity-60"
                >
                  {creatingCampaign ? 'Création…' : 'Créer et diffuser la campagne'}
                </button>
              </div>
              {campaignTotalDebitCents > 0 && !canAffordCampaign && (
                <div className="mt-2 text-sm text-red-600">Budget insuffisant.</div>
              )}
            </div>
          </form>
        </section>

        <section className="mt-6">
          <h2 className="font-extrabold">Mes missions</h2>
          <div className="mt-3 grid grid-cols-1 gap-3">
            {items.map((m) => (
              <div key={m.id} className="aq-card p-4">
                {(() => {
                  const isExhausted = (m.quantityRemaining ?? 0) <= 0;
                  const displayStatus = isExhausted ? 'ÉPUISÉ' : m.status;
                  return (
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-extrabold">{m.title}</div>
                    <div className="text-sm opacity-80 mt-1">{m.description}</div>
                    <div className="text-xs opacity-70 mt-2">
                      Statut: <b>{displayStatus}</b> • Restant: <b>{m.quantityRemaining}</b> / {m.quantityTotal}
                      {m.missionType ? (
                        <>
                          {' '}
                          • Type: <b>{m.missionType.code}</b>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <button
                    className="aq-btn"
                    onClick={() => onToggle(m)}
                    disabled={isExhausted}
                    title={isExhausted ? 'Épuisé' : m.status === 'ACTIVE' ? 'Mettre en pause' : 'Activer'}
                  >
                    {isExhausted ? 'Épuisé' : m.status === 'ACTIVE' ? 'Pause' : 'Activer'}
                  </button>
                </div>
                  );
                })()}
              </div>
            ))}

            {!loading && items.length === 0 ? (
              <div className="rounded-2xl border p-6 text-center opacity-70">Aucune mission pour le moment.</div>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="text-sm font-semibold text-slate-700">
        {props.label} {props.required ? <span className="text-red-600">*</span> : null}
      </label>
      <input
        className="mt-1 w-full aq-input"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        required={props.required}
      />
    </div>
  );
}

