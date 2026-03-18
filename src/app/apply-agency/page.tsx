'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { applyAsAgency } from '@/lib/api';

export default function ApplyAgencyPage() {
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [form, setForm] = useState({
    email: '',
    agencyName: '',
    contactName: '',
    phone: '',
    website: '',
    instagram: '',
    city: '',
    province: '',
    country: 'Canada',
    description: '',
  });

  const set = (k: keyof typeof form) => (v: string) => setForm((prev) => ({ ...prev, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setOk(null);
    setLoading(true);
    try {
      const res = await applyAsAgency({
        email: form.email,
        agencyName: form.agencyName,
        contactName: form.contactName || undefined,
        phone: form.phone || undefined,
        website: form.website || undefined,
        instagram: form.instagram || undefined,
        city: form.city || undefined,
        province: form.province || undefined,
        country: form.country || undefined,
        description: form.description || undefined,
      });

      setOk(res.message || 'Demande envoyée ✅');
      setForm({
        email: '',
        agencyName: '',
        contactName: '',
        phone: '',
        website: '',
        instagram: '',
        city: '',
        province: '',
        country: 'Canada',
        description: '',
      });
    } catch (e: any) {
      setErr(e?.message || "Impossible d'envoyer la demande");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold">Demande d'accès Agence</h1>
          <Link href="/" className="underline text-sm">
            Retour à la connexion
          </Link>
        </div>

        <p className="text-sm opacity-70 mt-2">
          Recommandé : email + infos agence. Après validation, l’admin active votre compte agence.
        </p>

        {ok ? (
          <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{ok}</div>
        ) : null}
        {err ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</div>
        ) : null}

        <form onSubmit={onSubmit} className="mt-6 grid grid-cols-1 gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Email" required value={form.email} onChange={set('email')} />
            <Field label="Nom de l'agence" required value={form.agencyName} onChange={set('agencyName')} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Contact" value={form.contactName} onChange={set('contactName')} />
            <Field label="Téléphone" value={form.phone} onChange={set('phone')} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Ville" value={form.city} onChange={set('city')} />
            <Field label="Province" value={form.province} onChange={set('province')} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Pays" value={form.country} onChange={set('country')} />
            <Field label="Site web" value={form.website} onChange={set('website')} placeholder="https://..." />
          </div>

          <Field label="Instagram" value={form.instagram} onChange={set('instagram')} placeholder="@..." />
          <TextArea label="Description" value={form.description} onChange={set('description')} placeholder="Ex: agence marketing / gestion multi-marques…" />

          <button disabled={loading} className="rounded-xl border px-4 py-2 font-bold disabled:opacity-60" type="submit">
            {loading ? 'Envoi…' : 'Envoyer la demande'}
          </button>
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
      <label className="text-sm font-semibold">
        {props.label} {props.required ? <span className="text-red-600">*</span> : null}
      </label>
      <input
        className="mt-1 w-full rounded-xl border px-3 py-2"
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
      <label className="text-sm font-semibold">{props.label}</label>
      <textarea
        className="mt-1 w-full rounded-xl border px-3 py-2 min-h-[110px]"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
      />
    </div>
  );
}
