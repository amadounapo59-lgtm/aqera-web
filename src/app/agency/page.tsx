import Link from 'next/link';

export default function AgencyHomePage() {
  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold">Agence</h1>
          <Link href="/" className="underline text-sm">Accueil</Link>
        </div>

        <p className="mt-2 opacity-70 text-sm">
          Connectez vos marques, créez des missions, suivez la performance et gérez l'abonnement.
        </p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border p-4">
            <div className="font-bold">Abonnement</div>
            <p className="text-sm opacity-70 mt-1">Gérez votre essai de 14 jours et choisissez un plan.</p>
            <Link href="/billing" className="underline text-sm mt-3 inline-block">Voir les plans</Link>
          </div>

          <div className="rounded-xl border p-4">
            <div className="font-bold">Marques gérées</div>
            <p className="text-sm opacity-70 mt-1">
              Le module multi-marques (liaison marque ↔ agence, création de missions...) arrive ici.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
