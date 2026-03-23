'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clearAuth } from '@/lib/auth';

const LINKS = [
  { href: '/brand', label: 'Tableau de bord' },
  { href: '/billing', label: "Gérer l'abonnement" },
  { href: '/brand/missions', label: 'Missions' },
  { href: '/brand/campaigns', label: 'Campaigns' },
  { href: '/brand/analytics', label: 'Analytics & ROI' },
  { href: '/brand/ai-campaign', label: 'AI Campaign Builder' },
  { href: '/brand/staff', label: 'Employés' },
  { href: '/brand/redeem', label: 'Valider une carte' },
  { href: '/brand/settings', label: 'Paramètres' },
] as const;

function linkActive(href: string, activePath: string): boolean {
  if (href === '/brand') return activePath === '/brand';
  /** Sous-routes : /brand/campaigns/:id, /brand/campaigns/:id/roi */
  if (href === '/brand/campaigns') return activePath.startsWith('/brand/campaigns');
  return activePath === href || activePath.startsWith(`${href}/`);
}

type Props = { activePath: string; className?: string };

export function BrandTopNav({ activePath, className = '' }: Props) {
  const router = useRouter();
  return (
    <nav className={`flex items-center gap-1 flex-wrap ${className}`}>
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={`aq-nav-link ${linkActive(href, activePath) ? 'active' : ''}`}
        >
          {label}
        </Link>
      ))}
      <button
        type="button"
        onClick={() => {
          clearAuth();
          router.replace('/');
        }}
        className="aq-btn !text-red-600 hover:!bg-red-50 hover:!border-red-200"
      >
        Déconnexion
      </button>
    </nav>
  );
}
