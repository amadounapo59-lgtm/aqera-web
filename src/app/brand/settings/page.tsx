'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { brandMe, brandUpdateMe, brandUploadLogo, brandUploadCover, imageUrl, BrandProfileUpdatePayload, BRAND_CATEGORIES } from '@/lib/api';
import { BrandTopNav } from '@/components/BrandTopNav';

export default function BrandSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [brand, setBrand] = useState<any>(null);
  const [form, setForm] = useState<BrandProfileUpdatePayload>({});
  const [showLogoUrl, setShowLogoUrl] = useState(false);
  const [showCoverUrl, setShowCoverUrl] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const r = await brandMe();
      setBrand(r.brand);
      const brandAny = r.brand as any;
      setForm({
        description: r.brand?.description ?? '',
        logoUrl: r.brand?.logoUrl ?? '',
        website: brandAny?.website ?? '',
        instagram: brandAny?.instagram ?? '',
        coverUrl: r.brand?.coverUrl ?? '',
        category: brandAny?.category ?? 'RESTAURANT',
      });
    } catch (e: any) {
      setErr(e?.message || 'Impossible de charger les informations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const set = (k: keyof BrandProfileUpdatePayload) => (v: string) =>
    setForm((p) => ({ ...p, [k]: v }));

  const onLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(null);
    setOk(null);
    setUploadingLogo(true);
    try {
      const res = await brandUploadLogo(file);
      setForm((p) => ({ ...p, logoUrl: res.logoUrl }));
      setBrand(res.brand);
      setOk('Logo mis à jour ✅');
    } catch (e: any) {
      setErr(e?.message || 'Impossible d’uploader l’image');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const onCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(null);
    setOk(null);
    setUploadingCover(true);
    try {
      const res = await brandUploadCover(file);
      setForm((p) => ({ ...p, coverUrl: res.coverUrl }));
      setBrand(res.brand);
      setOk('Image de couverture mise à jour ✅');
    } catch (e: any) {
      setErr(e?.message || 'Impossible d’uploader l’image');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setOk(null);
    setErr(null);
    setSaving(true);
    try {
      const payload: BrandProfileUpdatePayload = {
        description: form.description?.trim() ? form.description.trim() : undefined,
        logoUrl: form.logoUrl?.trim() ? form.logoUrl.trim() : undefined,
        website: form.website?.trim() ? form.website.trim() : undefined,
        instagram: form.instagram?.trim() ? form.instagram.trim() : undefined,
        coverUrl: form.coverUrl?.trim() ? form.coverUrl.trim() : undefined,
        category: form.category ?? 'RESTAURANT',
      };
      const r = await brandUpdateMe(payload);
      setBrand(r.brand);
      setOk('Enregistré ✅');
    } catch (e: any) {
      setErr(e?.message || 'Enregistrement impossible');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-3 flex justify-end">
          <BrandTopNav activePath="/brand/settings" />
        </div>
      </header>
      <div className="mx-auto max-w-3xl p-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Paramètres Marque</h1>
            <p className="text-sm text-slate-500 mt-1">
              Le <strong>logo</strong> que vous ajoutez ici sert d&apos;icône pour toutes vos missions et cartes cadeaux côté application mobile. Site web, Instagram et description apparaissent aussi aux utilisateurs.
            </p>
          </div>
          <Link href="/brand" className="text-sm text-[rgb(var(--aq-accent))] hover:underline">Retour dashboard</Link>
        </div>

        {loading ? (
          <div className="mt-8 text-sm text-slate-500">Chargement…</div>
        ) : null}

        {err ? (
          <div className="mt-4 aq-alert-error">{err}</div>
        ) : null}
        {ok ? (
          <div className="mt-4 aq-alert-success">{ok}</div>
        ) : null}

        {!loading && brand ? (
          <form onSubmit={onSave} className="mt-6 grid grid-cols-1 gap-4">
            <div className="aq-card-soft p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-slate-500">Marque</div>
                  <div className="text-lg font-extrabold text-slate-900">{brand.name}</div>
                </div>
                <div className="text-xs text-slate-400">
                  Slug: <span className="font-mono">{brand.slug}</span>
                </div>
              </div>
            </div>

            <div className="aq-card-soft p-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Catégorie de la marque (obligatoire)</label>
              <select
                value={form.category ?? 'RESTAURANT'}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="aq-input"
              >
                {BRAND_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <p className="text-xs text-slate-400 mt-1">Cette catégorie permet aux utilisateurs de découvrir votre marque dans l’app.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Site web" value={form.website || ''} onChange={set('website')} placeholder="https://..." />
              <Field label="Instagram" value={form.instagram || ''} onChange={set('instagram')} placeholder="https://instagram.com/toncompte" />
            </div>

            <div className="rounded-2xl border p-4 space-y-3">
              <div className="text-sm font-semibold text-slate-900">Logo de la marque</div>
              <p className="text-xs text-slate-400">
                Ce logo sert d’icône pour vos missions et cartes cadeaux côté application mobile. JPG, PNG, WebP ou GIF (max 2 Mo).
              </p>
              <div className="flex flex-wrap items-center gap-4">
                {(form.logoUrl || brand?.logoUrl) ? (
                  <img
                    src={imageUrl(form.logoUrl || brand?.logoUrl)}
                    alt="Logo"
                    className="h-20 w-20 rounded-xl border border-slate-200 object-contain bg-slate-50"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-xl border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-slate-400 text-xs">
                    Aucun logo
                  </div>
                )}
                <div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={onLogoFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingLogo}
                    onClick={() => logoInputRef.current?.click()}
                    className="aq-btn"
                  >
                    {uploadingLogo ? 'Envoi…' : 'Choisir une image'}
                  </button>
                </div>
              </div>
              <div className="text-xs text-slate-400">
                Ou <button type="button" onClick={() => setShowLogoUrl(!showLogoUrl)} className="underline text-slate-600">{showLogoUrl ? 'masquer le champ URL' : 'coller un lien (URL)'}</button>.
              </div>
              {showLogoUrl && (
                <Field label="Logo (URL)" value={form.logoUrl || ''} onChange={set('logoUrl')} placeholder="https://.../logo.png" />
              )}
            </div>

            <div className="rounded-2xl border p-4 space-y-3">
              <div className="text-sm font-semibold text-slate-900">Image de couverture (bannière)</div>
              <p className="text-xs text-slate-400">
                Bannière affichée dans la boutique de l’app mobile. JPG, PNG, WebP ou GIF (max 2 Mo).
              </p>
              <div className="flex flex-wrap items-center gap-4">
                {(form.coverUrl || brand?.coverUrl) ? (
                  <img
                    src={imageUrl(form.coverUrl || brand?.coverUrl)}
                    alt="Cover"
                    className="h-24 w-full max-w-[280px] rounded-xl border border-slate-200 object-cover bg-slate-50"
                  />
                ) : (
                  <div className="h-24 w-full max-w-[280px] rounded-xl border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-slate-400 text-xs">
                    Aucune image
                  </div>
                )}
                <div>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={onCoverFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                    className="aq-btn"
                  >
                    {uploadingCover ? 'Envoi…' : 'Choisir une image'}
                  </button>
                </div>
              </div>
              <div className="text-xs text-slate-400">
                Ou <button type="button" onClick={() => setShowCoverUrl(!showCoverUrl)} className="underline text-slate-600">{showCoverUrl ? 'masquer le champ URL' : 'coller un lien (URL)'}</button>.
              </div>
              {showCoverUrl && (
                <Field label="Cover (URL)" value={form.coverUrl || ''} onChange={set('coverUrl')} placeholder="https://.../cover.jpg" />
              )}
            </div>

            <TextArea label="Description" value={form.description || ''} onChange={set('description')} placeholder="Ex: restaurant africain haut de gamme à Trois-Rivières…" />

            <button
              disabled={saving}
              className="aq-btn-primary"
              type="submit"
            >
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>

            <div className="text-xs text-slate-400">
              Tu peux uploader le logo et la bannière ci-dessus ou coller des URLs si tes images sont déjà en ligne.
            </div>
          </form>
        ) : null}
      </div>
    </main>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-sm font-semibold text-slate-700">{props.label}</label>
      <input
        className="aq-input mt-1"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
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
        className="aq-input mt-1 min-h-[110px]"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
      />
    </div>
  );
}
