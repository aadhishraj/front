'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { Loader2 } from 'lucide-react';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, accessToken, isLoading, fetchMe } = useAuthStore();

  useEffect(() => {
    if (!accessToken && !user) {
      router.replace('/login');
    } else if (accessToken && !user && !isLoading) {
      fetchMe();
    }
  }, [accessToken, user, isLoading, router, fetchMe]);

  if (!accessToken && !user) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}