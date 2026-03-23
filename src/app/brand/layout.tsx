'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getUser } from '@/lib/auth';
import { brandMe } from '@/lib/api';

export default function BrandLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  useEffect(() => {
    const user = getUser();
    const role = (user?.role || '').toUpperCase();
    if (!user || !['BRAND', 'BRAND_OWNER', 'BRAND_STAFF'].includes(role)) {
      setCheckingSubscription(false);
      return;
    }
    if (user.mustChangePassword && pathname !== '/brand/change-password') {
      router.replace('/brand/change-password');
      setCheckingSubscription(false);
      return;
    }
    const check = async () => {
      try {
        const me = (await brandMe()) as any;
        const status = (me?.brand?.subscriptionStatus || me?.subscription?.subscriptionStatus || '').toUpperCase();
        const trialEndsAt = me?.brand?.trialEndsAt || me?.subscription?.trialEndsAt || null;
        const trialExpired =
          status === 'TRIALING' && trialEndsAt ? new Date(trialEndsAt).getTime() < Date.now() : false;
        const allowed = status === 'ACTIVE' || (status === 'TRIALING' && !trialExpired);
        if (!allowed && pathname !== '/brand/change-password') {
          router.replace('/billing?required=1');
          return;
        }
      } catch {
        // If /brands/me fails we keep existing auth flow behavior.
      } finally {
        setCheckingSubscription(false);
      }
    };
    check();
  }, [pathname, router]);

  if (checkingSubscription) {
    return <div className="min-h-screen aq-main flex items-center justify-center text-slate-500">Chargement…</div>;
  }

  return <>{children}</>;
}
