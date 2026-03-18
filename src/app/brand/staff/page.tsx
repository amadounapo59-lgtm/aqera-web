'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import {
  brandListStaff,
  brandCreateStaff,
  brandDisableStaff,
  brandEnableStaff,
  type BrandStaffItem,
} from '@/lib/api';
import { clearAuth } from '@/lib/auth';

export default function BrandStaffPage() {
  const [staff, setStaff] = useState<BrandStaffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const [modal, setModal] = useState<{ email: string; tempPassword: string; expiresAt: string } | null>(null);
  const [actionId, setActionId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const r = await brandListStaff();
      setStaff(r.staff ?? []);
    } catch (e: any) {
      setErr(e?.message ?? 'Impossible de charger la liste');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const e2 = email.trim().toLowerCase();
    if (!e2) {
      setErr('Email obligatoire');
      return;
    }
    setErr(null);
    setAdding(true);
    try {
      const res = await brandCreateStaff({ email: e2, name: name.trim() || undefined });
      setModal({
        email: res.email,
        tempPassword: res.tempPassword,
        expiresAt: res.expiresAt,
      });
      setEmail('');
      setName('');
      await load();
    } catch (e: any) {
      setErr(e?.message ?? 'Création impossible');
    } finally {
      setAdding(false);
    }
  };

  const copyCredentials = () => {
    if (!modal) return;
    const text = `Email: ${modal.email}\nMot de passe temporaire: ${modal.tempPassword}\nExpire le: ${modal.expiresAt}`;
    void navigator.clipboard.writeText(text);
  };

  const onDisable = async (s: BrandStaffItem) => {
    if (!confirm(`Désactiver l’accès de ${s.email} ?`)) return;
    setActionId(s.id);
    setErr(null);
    try {
      await brandDisableStaff(s.id);
      await load();
    } catch (e: any) {
      setErr(e?.message ?? 'Action impossible');
    } finally {
      setActionId(null);
    }
  };

  const onEnable = async (s: BrandStaffItem) => {
    setActionId(s.id);
    setErr(null);
    try {
      await brandEnableStaff(s.id);
      await load();
    } catch (e: any) {
      setErr(e?.message ?? 'Action impossible');
    } finally {
      setActionId(null);
    }
  };

  return (
    <main className="aq-main min-h-screen">
      <header className="aq-topbar">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <img src="/aqera-logo.png" alt="AQERA" className="h-9 w-9 rounded-xl border border-white/10 object-contain bg-white/5 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-neutral-500">AQERA</div>
              <div className="text-lg font-bold text-white">Employés · Mode Caisse</div>
            </div>
          </div>
          <nav className="flex items-center gap-2">
            <Link href="/brand" className="px-4 py-2 rounded-lg text-sm font-medium aq-nav-link">Tableau de bord</Link>
            <Link href="/brand/staff" className="px-4 py-2 rounded-lg text-sm font-medium text-[rgb(var(--aq-primary))] bg-[rgb(var(--aq-primary))]/10">Employés</Link>
            <Link href="/brand/redeem" className="px-4 py-2 rounded-lg text-sm font-medium aq-nav-link">Valider une carte</Link>
            <button type="button" onClick={load} className="aq-btn" disabled={loading}>Rafraîchir</button>
            <button type="button" onClick={() => { clearAuth(); window.location.href = '/'; }} className="px-4 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50">Déconnexion</button>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-6xl p-6">
        {err ? <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-4 text-red-700 text-sm">{err}</div> : null}

        <section className="mb-8 aq-card p-6">
          <h2 className="text-lg font-bold text-white">Ajouter un employé</h2>
          <p className="text-sm text-neutral-600 mt-1">L’employé pourra se connecter sur l’app AQERA (email + mot de passe temporaire) et utiliser le Mode Caisse pour valider les codes.</p>
          <form onSubmit={onAdd} className="mt-4 flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-sm font-semibold text-neutral-700">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="employe@exemple.com" className="mt-1.5 w-64 rounded-xl aq-input" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-neutral-700">Nom (optionnel)</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Prénom Nom" className="mt-1.5 w-48 rounded-xl aq-input" />
            </div>
            <button type="submit" disabled={adding || !email.trim()} className="rounded-xl bg-[rgb(var(--aq-primary))] text-white font-semibold py-2.5 px-5 hover:opacity-95 disabled:opacity-60 transition">{adding ? 'Création…' : 'Ajouter un employé'}</button>
          </form>
        </section>

        <section className="aq-card overflow-hidden">
          <h2 className="text-lg font-bold text-white p-6 pb-2">Liste des employés</h2>
          <p className="text-sm text-neutral-600 px-6 pb-4">Les employés désactivés ne peuvent plus se connecter au Mode Caisse.</p>
          {loading ? (
            <div className="p-8 text-center text-neutral-500">Chargement…</div>
          ) : staff.length === 0 ? (
            <div className="p-8 text-center text-neutral-500">Aucun employé. Ajoutez-en un ci-dessus.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    <th className="px-6 py-3 text-sm font-semibold text-neutral-700">Email</th>
                    <th className="px-6 py-3 text-sm font-semibold text-neutral-700">Nom</th>
                    <th className="px-6 py-3 text-sm font-semibold text-neutral-700">Statut</th>
                    <th className="px-6 py-3 text-sm font-semibold text-neutral-700">Créé le</th>
                    <th className="px-6 py-3 text-sm font-semibold text-neutral-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((s) => (
                    <tr key={s.id} className="border-b border-white/10 hover:bg-white/5">
                      <td className="px-6 py-3 text-sm text-white">{s.email}</td>
                      <td className="px-6 py-3 text-sm text-neutral-600">{s.name ?? '—'}</td>
                      <td className="px-6 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${s.isActive ? 'aq-badge-success' : 'aq-badge-muted'}`}>
                          {s.isActive ? 'Actif' : 'Désactivé'}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-sm text-neutral-600">{s.createdAt ? new Date(s.createdAt).toLocaleDateString('fr-CA') : '—'}</td>
                      <td className="px-6 py-3">
                        {s.isActive ? (
                          <button type="button" onClick={() => onDisable(s)} disabled={actionId === s.id} className="text-sm text-amber-600 hover:underline disabled:opacity-50">Désactiver</button>
                        ) : (
                          <button type="button" onClick={() => onEnable(s)} disabled={actionId === s.id} className="text-sm text-green-600 hover:underline disabled:opacity-50">Réactiver</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="mt-6 rounded-xl bg-blue-50 border border-blue-200 p-4 text-blue-800 text-sm">
          <strong>Mode Caisse (app mobile)</strong> : l’employé télécharge l’app AQERA, se connecte avec l’email et le mot de passe temporaire, change le mot de passe à la première connexion, puis accède uniquement à « Valider » et « Historique ».
        </div>
      </div>

      {modal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="aq-card max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-white">Identifiants employé</h3>
            <p className="text-sm text-neutral-600 mt-1">Transmettez ces identifiants à l’employé (ils ne seront plus affichés ensuite).</p>
            <div className="mt-4 space-y-2 rounded-xl aq-card-soft p-4 font-mono text-sm">
              <p><span className="text-neutral-500">Email :</span> {modal.email}</p>
              <p><span className="text-neutral-500">Mot de passe temporaire :</span> {modal.tempPassword}</p>
              <p><span className="text-neutral-500">Expire le :</span> {new Date(modal.expiresAt).toLocaleString('fr-CA')}</p>
            </div>
            <p className="mt-3 text-xs text-neutral-500">L’employé devra changer le mot de passe à la première connexion.</p>
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={copyCredentials} className="rounded-xl bg-[rgb(var(--aq-primary))] text-white font-semibold py-2.5 px-5 hover:opacity-95">Copier</button>
              <button type="button" onClick={() => setModal(null)} className="rounded-xl aq-btn">Fermer</button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
