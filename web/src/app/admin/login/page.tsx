'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Lock, Mail, ShieldAlert, ArrowRight, Loader2 } from 'lucide-react';
import { isAdminUser, isSupabaseConfigured, supabase } from '@/lib/supabase';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function check() {
      if (!supabase) {
        if (active) setCheckingSession(false);
        return;
      }
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!active) return;
      if (session?.user && isAdminUser(session.user)) {
        router.replace('/admin');
        return;
      }
      setCheckingSession(false);
    }
    void check();
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabase || !isSupabaseConfigured) {
      setError('Supabase environment variables are not configured.');
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      if (!isAdminUser(data.user)) {
        await supabase.auth.signOut();
        setError('Access denied. This account does not have admin privileges.');
        return;
      }

      router.replace('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-5 pt-24">
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <section className="min-h-[82vh] flex items-center justify-center px-5 pt-28 pb-16">
      <div className="w-full max-w-[440px] glass-surface rounded-2xl p-7 sm:p-8 flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Image
            src="/gymbro-icon.png"
            alt="GymBroz Logo"
            width={40}
            height={40}
            className="w-10 h-10 rounded-lg object-contain mix-blend-lighten border border-white/10"
          />
          <div>
            <span className="font-label text-label-sm uppercase text-accent-cyan">
              Admin Console
            </span>
            <h1 className="font-headline text-headline-sm text-on-surface">
              GymBroz Admin Sign In
            </h1>
          </div>
        </div>

        <p className="font-body text-body-sm text-on-surface-muted">
          Sign in with your authorized administrator email and password to access app insights,
          users, exercise curation, and moderation.
        </p>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg bg-red-500/10 border border-red-500/30 px-3.5 py-3 text-body-sm text-red-300"
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-email" className="font-label text-label-md text-on-surface">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gymbroz.app"
                className="w-full rounded-DEFAULT bg-surface border border-white/10 pl-10 pr-3.5 py-2.5 text-body-md text-on-surface placeholder:text-on-surface-muted/60 focus:outline-none focus:border-accent-cyan"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-password" className="font-label text-label-md text-on-surface">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-DEFAULT bg-surface border border-white/10 pl-10 pr-3.5 py-2.5 text-body-md text-on-surface placeholder:text-on-surface-muted/60 focus:outline-none focus:border-accent-cyan"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-DEFAULT bg-primary hover:bg-primary-hover disabled:opacity-60 px-5 py-3 font-label text-label-lg text-on-primary transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Admin Session...</span>
              </>
            ) : (
              <>
                <span>Sign In to Admin Panel</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
}
