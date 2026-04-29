'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/lib/api';
import { Loader2 } from 'lucide-react';

export default function OAuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    const token   = searchParams.get('token');
    const refresh = searchParams.get('refresh');

    if (!token) {
      router.replace('/login?error=no_token');
      return;
    }

    // Store tokens
    localStorage.setItem('access_token', token);
    if (refresh) {
      localStorage.setItem('refresh_token', refresh);
    }

    // Fetch user profile with the new token
    authApi.me()
      .then((res) => {
        setAuth(res.data.data.user, token);
        router.replace('/');
      })
      .catch(() => {
        router.replace('/login?error=oauth_error');
      });
  }, [searchParams, router, setAuth]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      <p className="text-sm text-gray-500">Completing sign in…</p>
    </div>
  );
}