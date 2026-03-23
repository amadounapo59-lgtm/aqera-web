'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, setAuth, getToken } from '@/lib/auth';
import { changePassword } from '@/lib/api';

export default function BrandChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const user = getUser();
    if (!user || (user.role || '').toUpperCase() !== 'BRAND') {
      router.replace('/');
      return;
    }
    if (!user.mustChangePassword) {
      router.replace('/brand');
    }
  }, [router]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setLoading(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      setSuccess(true);
      const currentUser = getUser();
      const token = getToken();
      if (token && currentUser && res.user) {
        setAuth(token, { ...currentUser, ...res.user, mustChangePassword: false });
      }
      setTimeout(() => router.replace('/brand'), 1200);
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de modifier le mot de passe');
    } finally {
      setLoading(false);
    }
  };

  const user = getUser();
  if (!user || (user.role || '').toUpperCase() !== 'BRAND') return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative z-10">
      <div className="w-full max-w-md aq-card p-8">
        <div className="flex items-center gap-3 mb-6">
          <img src="/aqera-logo.png" alt="AQERA" className="h-9 w-9 rounded-xl border border-slate-200 object-contain bg-slate-50 shrink-0" />
          <div>
            <h1 className="text-lg font-bold text-slate-900">Espace Marque</h1>
            <p className="text-sm text-slate-500">Changer votre mot de passe</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 mb-6">
          Pour des raisons de sécurité, veuillez définir un nouveau mot de passe. Utilisez le mot de passe temporaire reçu par email pour la première connexion.
        </p>

        {success ? (
          <div className="aq-alert-success p-4 text-center text-center">
            Mot de passe mis à jour. Redirection vers le dashboard…
          </div>
        ) : (
          <>
            {error ? (
              <div className="mb-4 aq-alert-error">{error}</div>
            ) : null}

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">Mot de passe actuel (temporaire)</label>
                <input
                  type="password"
                  className="mt-1.5 w-full aq-input mt-1.5 w-full py-3"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Mot de passe reçu par email"
                  autoComplete="current-password"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Nouveau mot de passe</label>
                <input
                  type="password"
                  className="mt-1.5 w-full aq-input mt-1.5 w-full py-3"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 caractères"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Confirmer le nouveau mot de passe</label>
                <input
                  type="password"
                  className="mt-1.5 w-full aq-input mt-1.5 w-full py-3"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repéter le mot de passe"
                  autoComplete="new-password"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full aq-btn-primary w-full py-3"
              >
                {loading ? 'Enregistrement…' : 'Changer le mot de passe'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
