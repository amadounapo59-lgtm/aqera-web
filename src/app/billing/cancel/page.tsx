import Link from 'next/link';

export default function BillingCancelPage() {
  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl font-extrabold">Paiement annulé</h1>
        <p className="mt-2 opacity-80">Aucun paiement n'a été effectué.</p>
        <div className="mt-4 flex gap-3">
          <Link href="/billing" className="rounded-xl border px-4 py-2 font-bold">Revenir</Link>
          <Link href="/" className="rounded-xl border px-4 py-2">Connexion</Link>
        </div>
      </div>
    </main>
  );
}
