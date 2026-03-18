'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { getUser } from '@/lib/auth';

export default function BrandLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const user = getUser();
    const role = (user?.role || '').toUpperCase();
    if (!user || !['BRAND', 'BRAND_OWNER', 'BRAND_STAFF'].includes(role)) return;
    if (user.mustChangePassword && pathname !== '/brand/change-password') {
      router.replace('/brand/change-password');
    }
  }, [pathname, router]);

  return <>{children}</>;
}
