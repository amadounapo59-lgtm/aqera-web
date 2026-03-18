# AQERA Web Dashboard (Next.js)

## Prérequis
- Node 20+ recommandé

## Config
Crée un fichier `.env.local` à la racine:

```
NEXT_PUBLIC_API_BASE_URL=http://192.168.1.187:3000
```

## Lancer en local

```
npm install
npm run dev
```

Ouvre: http://localhost:3001 (ou le port indiqué).

## Pages
- `/login` : connexion
- `/admin` : validation des missions (ADMIN)
- `/brand` : redeem carte cadeau par code (BRAND)
- `/user` : mini tableau de bord utilisateur (USER)

## Notes
- Le JWT est stocké dans `localStorage`.
- Les erreurs backend sont "nettoyées" côté UI (pas d'"Internal Server Error" brut).
