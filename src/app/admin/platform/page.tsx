'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import {
  adminGetPlatformBudget,
  adminCreatePlatformCampaign,
  adminListPlatformCampaigns,
  trackScreenView,
  type CreatePlatformCampaignPayload,
} from '@/lib/api';

export default function AdminPlatformPage() {
  const [budget, setBudget] = useState<{
    platformAvailableCents: number;
    platformMarginCents: number;
    platformSpentCents: number;
  } | null>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [formOk, setFormOk] = useState<string | null>(null);

  const [form, setForm] = useState<CreatePlatformCampaignPayload>({
    platform: 'INSTAGRAM',
    missionTypeCode: 'FOLLOW_AQERA',
    quantity: 50,
    title: '',
    description: '',
    actionUrl: '',
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [b, c] = await Promise.all([
        adminGetPlatformBudget(),
        adminListPlatformCampaigns(),
      ]);
      setBudget(b);
      setCampaigns(c.campaigns ?? []);
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de charger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    trackScreenView('admin_platform_budget');
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.actionUrl.trim() || (form.quantity ?? 0) <= 0) {
      setError('Remplis tous les champs obligatoires.');
      return;
    }
    setCreating(true);
    setError(null);
    setFormOk(null);
    try {
      await adminCreatePlatformCampaign(form);
      setFormOk('Campagne créée ✅');
      setForm((p) => ({ ...p, title: '', description: '', actionUrl: '' }));
      await load();
    } catch (e: any) {
      setError(e?.message ?? 'Création impossible');
    } finally {
      setCreating(false);
    }
  };

  return (
    <AppShell
      title="Budget AQERA"
      allowRoles={['ADMIN']}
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
    >
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Budget AQERA</h1>
        <button type="button" onClick={load} disabled={loading} className="aq-btn">
          {loading ? 'Chargement…' : 'Rafraîchir'}
        </button>
      </div>

      {error ? <div className="mt-4 aq-alert-error">{error}</div> : null}
      {formOk ? <div className="mt-4 aq-alert-success">{formOk}</div> : null}

      {/* AQERA Budget */}
      <section className="mt-6 aq-card p-5">
        <h2 className="font-bold text-slate-900">Budget plateforme</h2>
        <p className="text-sm text-neutral-500 mt-1">
          Alimenté par la marge (0,10 $ par mission marque). Utilisable pour les campagnes AQERA (parrainage, follow, avis, story).
        </p>
        {loading && !budget ? (
          <p className="mt-4 text-neutral-500">Chargement…</p>
        ) : budget ? (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border p-4">
              <div className="text-sm text-neutral-500">Disponible</div>
              <div className="text-2xl font-extrabold text-slate-900">
                {(budget.platformAvailableCents / 100).toFixed(2)} $
              </div>
            </div>
            <div className="rounded-xl border p-4">
              <div className="text-sm text-neutral-500">Cumul marge (Earned)</div>
              <div className="text-2xl font-extrabold text-slate-900">
                {(budget.platformMarginCents / 100).toFixed(2)} $
              </div>
            </div>
            <div className="rounded-xl border p-4">
              <div className="text-sm text-neutral-500">Dépensé (Spent)</div>
              <div className="text-2xl font-extrabold text-slate-900">
                {(budget.platformSpentCents / 100).toFixed(2)} $
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* Create campaign form */}
      <section className="mt-8 aq-card p-5">
        <h2 className="font-bold text-slate-900">Créer une campagne AQERA</h2>
        <p className="text-sm text-neutral-500 mt-1">
          Les campagnes utilisent le budget disponible (reward = missionType, pas de marge).
        </p>
        <form onSubmit={onSubmit} className="mt-4 grid gap-4 max-w-2xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-neutral-700">Plateforme</label>
              <select
                className="mt-1 aq-input w-full"
                value={form.platform}
                onChange={(e) => setForm((p) => ({ ...p, platform: e.target.value }))}
              >
                <option value="INSTAGRAM">Instagram</option>
                <option value="FACEBOOK">Facebook</option>
                <option value="TIKTOK">TikTok</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-neutral-700">Type de campagne</label>
              <select
                className="mt-1 aq-input w-full"
                value={form.missionTypeCode}
                onChange={(e) => setForm((p) => ({ ...p, missionTypeCode: e.target.value }))}
              >
                <option value="FOLLOW_AQERA">Follow AQERA</option>
                <option value="REFERRAL">Parrainage</option>
                <option value="REVIEW">Avis AQERA</option>
                <option value="STORY_AQERA">Story AQERA</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-700">Quantité</label>
            <input
              type="number"
              min={1}
              className="mt-1 aq-input w-32"
              value={form.quantity}
              onChange={(e) => setForm((p) => ({ ...p, quantity: Number(e.target.value) || 0 }))}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-700">Titre *</label>
            <input
              type="text"
              className="mt-1 aq-input w-full"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Ex: Suis AQERA sur Instagram"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-700">Description *</label>
            <textarea
              className="mt-1 aq-input w-full min-h-[80px]"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Instructions pour l'utilisateur"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-700">Lien (actionUrl) *</label>
            <input
              type="url"
              className="mt-1 aq-input w-full"
              value={form.actionUrl}
              onChange={(e) => setForm((p) => ({ ...p, actionUrl: e.target.value }))}
              placeholder="https://instagram.com/aqera..."
            />
          </div>
          <button type="submit" disabled={creating} className="aq-btn-primary w-fit">
            {creating ? 'Création…' : 'Créer la campagne'}
          </button>
        </form>
      </section>

      {/* List campaigns */}
      <section className="mt-8">
        <h2 className="font-bold text-slate-900">Campagnes AQERA</h2>
        <div className="mt-3 grid gap-3">
          {campaigns.length === 0 && !loading ? (
            <div className="aq-card p-6 text-center text-neutral-500">Aucune campagne.</div>
          ) : (
            campaigns.map((c) => (
              <div key={c.id} className="aq-card p-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900">{c.title}</div>
                  <div className="text-sm text-neutral-500 mt-1">{c.description}</div>
                  <div className="text-xs text-neutral-400 mt-2">
                    {c.platform} • {c.missionTypeCode} • Restant: {c.quantityRemaining} / {c.quantityTotal} • {c.status}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </AppShell>
  );
}
