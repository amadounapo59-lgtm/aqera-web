'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { login } from '@/lib/api';
import { setAuth } from '@/lib/auth';
import Link from 'next/link';

function roleTarget(role?: string) {
  const r = (role || 'USER').toUpperCase();
  if (r === 'ADMIN') return '/admin';
  if (r === 'BRAND' || r === 'BRAND_OWNER' || r === 'BRAND_STAFF') return '/brand';
  if (r === 'AGENCY') return '/agency';
  return '/user';
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await login(email, password);
      if (!res?.user) {
        const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://192.168.1.187:3000';
        setErr(`Réponse API invalide (utilisateur manquant). Backend attendu : ${apiUrl}`);
        return;
      }
      setAuth(res.token, res.user);
      const role = res.user.role ?? '';
      const mustChange = res.user.mustChangePassword === true;
      if ((role || '').toUpperCase() === 'BRAND' && mustChange) {
        router.replace('/brand/change-password');
      } else {
        router.replace(roleTarget(role));
      }
    } catch (e: any) {
      setErr(e?.message || 'Connexion impossible');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative z-10">
      <div className="w-full max-w-md aq-card p-8">
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <img src="/aqera-logo.png" alt="AQERA" className="h-11 w-11 rounded-2xl border border-slate-200 object-contain bg-slate-50" />
            <div>
              <div className="text-2xl font-bold tracking-tight text-slate-900">AQERA</div>
              <div className="text-sm text-slate-500">Dashboard (Admin / Brand / Agency)</div>
            </div>
          </div>
        </div>

        {err ? (
          <div className="mb-4 aq-alert-error">{err}</div>
        ) : null}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-slate-700">Email</label>
            <input
              className="mt-1.5 aq-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="vous@exemple.com"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-700">Mot de passe</label>
            <input
              className="mt-1.5 aq-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          <button disabled={loading} className="w-full aq-btn-primary" type="submit">
            {loading ? 'Connexion…' : 'Connexion'}
          </button>
        </form>

        <div className="text-xs text-slate-400 mt-5">
          API: <span className="font-mono">{process.env.NEXT_PUBLIC_API_BASE_URL || 'http://192.168.1.187:3000'}</span>
        </div>

        <div className="mt-5 flex flex-col gap-2 text-sm">
          <Link href="/apply" className="text-[rgb(var(--aq-accent))] font-medium hover:underline">
            Je suis une marque → Demander l&apos;accès
          </Link>
          <Link href="/apply-agency" className="text-[rgb(var(--aq-accent))] font-medium hover:underline">
            Je suis une agence → Demander l&apos;accès
          </Link>
        </div>
      </div>
    </div>
  );
}
