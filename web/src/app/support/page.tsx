import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, ShieldAlert, Trash2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Support & Account Deletion — GymBroz',
  description: 'Get help with GymBroz or request complete account and data deletion.',
};

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
      <div className="mb-10 space-y-3 border-b border-white/10 pb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-[#5CA0FF]">
          Help &amp; Data Control
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Support &amp; Account Deletion
        </h1>
        <p className="text-sm text-[#9AA4B8]">
          Need assistance with GymBroz or want to permanently delete your cloud &amp; local data?
        </p>
      </div>

      <div className="space-y-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#141820] p-6">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-[#075BFF]/15 p-3 text-[#5CA0FF]">
              <Trash2 className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-white">In-App Account Deletion (Instant)</h2>
              <p className="text-sm leading-relaxed text-[#9AA4B8]">
                Open <strong className="text-white">GymBroz</strong> → go to{' '}
                <strong className="text-white">Progress → Settings → Delete Account</strong> and
                confirm. This immediately deletes your authentication record, workouts, PRs, goals,
                step history, and GymBroz friendships from both your device and our cloud database.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#141820] p-6">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-[#075BFF]/15 p-3 text-[#5CA0FF]">
              <Mail className="h-5 w-5" />
            </div>
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-white">
                External Account Deletion &amp; Contact Support
              </h2>
              <p className="text-sm leading-relaxed text-[#9AA4B8]">
                If you uninstalled GymBroz and cannot access the in-app deletion button, email us
                from your registered account email address and we will permanently delete your
                account within 7 days.
              </p>
              <a
                href="mailto:support@svnate.com?subject=GymBroz%20Support%20/%20Account%20Deletion"
                className="inline-flex items-center gap-2 rounded-xl bg-[#075BFF] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1a6aff]"
              >
                <Mail className="h-4 w-4" />
                Email support@svnate.com
              </a>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#141820] p-6">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-[#075BFF]/15 p-3 text-[#5CA0FF]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-white">Legal Documents</h2>
              <p className="text-sm text-[#9AA4B8]">
                Read our{' '}
                <Link href="/privacy" className="text-[#5CA0FF] underline">
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link href="/terms" className="text-[#5CA0FF] underline">
                  Terms of Service
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
