'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { applyAsBrand, BRAND_CATEGORIES } from '@/lib/api';

export default function ApplyBrandPage() {
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [form, setForm] = useState({
    email: '',
    contactName: '',
    phone: '',
    businessName: '',
    category: '',
    address: '',
    city: '',
    province: 'QC',
    country: 'Canada',
    website: '',
    instagram: '',
    description: '',
    initialBudgetCents: '' as string | number,
  });

  const set = (k: keyof typeof form) => (v: string) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setOk(null);
    setLoading(true);
    try {
      const res = await applyAsBrand({
        email: form.email,
        businessName: form.businessName,
        contactName: form.contactName || undefined,
        phone: form.phone || undefined,
        category: form.category || undefined,
        address: form.address,
        city: form.city || undefined,
        province: form.province || undefined,
        country: form.country || undefined,
        website: form.website || undefined,
        instagram: form.instagram || undefined,
        description: form.description || undefined,
        initialBudgetCents: form.initialBudgetCents !== '' ? Math.max(0, Math.round(Number(form.initialBudgetCents) * 100)) : undefined,
      });
      setOk(res.message || 'Demande envoyée ✅');
      setForm({
        email: '',
        contactName: '',
        phone: '',
        businessName: '',
        category: '',
        address: '',
        city: '',
        province: 'QC',
        country: 'Canada',
        website: '',
        instagram: '',
        description: '',
        initialBudgetCents: '',
      });
    } catch (e: any) {
      setErr(e?.message || 'Impossible d\'envoyer la demande');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="aq-main min-h-screen p-6">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Demande d'accès Marque</h1>
          <Link href="/" className="text-[rgb(var(--aq-accent))] font-semibold text-sm hover:underline">
            Retour à la connexion
          </Link>
        </div>
        <p className="text-sm text-slate-500 mt-2">
          Recommandé : email + infos d’établissement. Après validation, l’admin active votre compte marque.
        </p>

        {ok ? (
          <div className="mt-4 aq-alert-success">{ok}</div>
        ) : null}
        {err ? (
          <div className="mt-4 aq-alert-error">{err}</div>
        ) : null}

        <form onSubmit={onSubmit} className="mt-6 aq-card p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Email" required value={form.email} onChange={set('email')} />
            <Field label="Nom (contact)" value={form.contactName} onChange={set('contactName')} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Téléphone" value={form.phone} onChange={set('phone')} />
            <div>
              <label className="text-sm font-semibold text-slate-700">
                Catégorie <span className="text-red-500">*</span>
              </label>
              <select
                className="mt-1.5 aq-input"
                required
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              >
                <option value="" disabled>
                  Sélectionne une catégorie
                </option>
                {BRAND_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Field label="Nom de la marque / établissement" required value={form.businessName} onChange={set('businessName')} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Ville" value={form.city} onChange={set('city')} />
            <Field label="Adresse" required value={form.address} onChange={set('address')} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Province" value={form.province} onChange={set('province')} placeholder="QC" />
            <Field label="Pays" value={form.country} onChange={set('country')} placeholder="Canada" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Site web" value={form.website} onChange={set('website')} placeholder="https://..." />
            <Field label="Instagram" value={form.instagram} onChange={set('instagram')} placeholder="@..." />
          </div>
          <TextArea label="Description" value={form.description} onChange={set('description')} placeholder="Ex: resto africain haut de gamme…" />

          <div>
            <label className="text-sm font-semibold text-slate-700">Budget initial souhaité (CAD $)</label>
            <input
              className="mt-1.5 aq-input"
              type="number"
              min={0}
              step={1}
              placeholder="Ex: 50 pour 50 $"
              value={form.initialBudgetCents === '' ? '' : form.initialBudgetCents}
              onChange={(e) => setForm((p) => ({ ...p, initialBudgetCents: e.target.value === '' ? '' : e.target.value }))}
            />
            <p className="text-xs text-slate-400 mt-1">Optionnel. Montant en dollars (ex: 50 = 50 $).</p>
          </div>

          <button
            disabled={loading}
            className="aq-btn-primary w-full"
            type="submit"
          >
            {loading ? 'Envoi…' : 'Envoyer la demande'}
          </button>

          <div className="text-xs text-slate-400">
            API: <span className="font-mono">{process.env.NEXT_PUBLIC_API_BASE_URL || 'http://192.168.1.187:3000'}</span>
          </div>
        </form>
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
        {props.label} {props.required ? <span className="text-red-500">*</span> : null}
      </label>
      <input
        className="mt-1.5 aq-input"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        required={props.required}
      />
    </div>
  );
}

function TextArea(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-sm font-semibold text-slate-700">{props.label}</label>
      <textarea
        className="mt-1.5 aq-input min-h-[110px] resize-y"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
      />
    </div>
  );
}
