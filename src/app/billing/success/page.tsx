import Link from 'next/link';

export default function BillingSuccessPage() {
  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl font-extrabold">Paiement confirmé ✅</h1>
        <p className="mt-2 opacity-80">
          Ton essai gratuit de 14 jours est actif. Tu peux maintenant utiliser ton tableau de bord.
        </p>
        <div className="mt-6 flex gap-3">
          <Link className="rounded-xl border px-4 py-2 font-bold" href="/">
            Aller au dashboard
          </Link>
          <Link className="rounded-xl border px-4 py-2" href="/billing">
            Voir les plans
          </Link>
        </div>
      </div>
    </main>
  );
}
