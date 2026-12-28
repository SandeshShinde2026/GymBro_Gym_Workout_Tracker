import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service — GymBroz',
  description: 'Terms of Service and Fitness Disclaimer for GymBroz.',
};

export default function TermsOfServicePage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
      <div className="mb-10 space-y-3 border-b border-white/10 pb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-[#5CA0FF]">
          Legal &amp; Compliance
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Terms of Service — GymBroz
        </h1>
        <p className="text-sm text-[#9AA4B8]">Effective Date: December 23, 2026</p>
      </div>

      <div className="space-y-8 text-sm leading-relaxed text-[#C7D0E0] sm:text-base">
        <p>
          By creating an account or using <strong className="text-white">GymBroz</strong> (
          <code className="text-white">com.svnate.gymbro</code>), you agree to these Terms of
          Service and our{' '}
          <Link href="/privacy" className="text-[#5CA0FF] underline">
            Privacy Policy
          </Link>
          .
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">1. Fitness &amp; Health Disclaimer</h2>
          <p>
            GymBroz is a workout and step-tracking journal for informational and personal fitness
            tracking purposes only. It does <strong className="text-white">not</strong> provide
            medical advice, diagnosis, or treatment. Consult a qualified healthcare professional
            before starting or modifying any exercise program.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">2. Accounts &amp; Acceptable Use</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              You are responsible for maintaining the confidentiality of your account credentials.
            </li>
            <li>
              You agree not to choose offensive, impersonating, or abusive usernames/display names,
              and not to harass other users through GymBroz friend requests.
            </li>
            <li>
              GymBroz provides <strong className="text-white">Block</strong> and{' '}
              <strong className="text-white">Report</strong> tools in-app; accounts that violate
              community standards may be suspended or removed.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">3. Your Data &amp; Ownership</h2>
          <p>
            You retain ownership of all workout, body weight, and activity data you log in GymBroz.
            You may export your data as JSON or permanently delete your account at any time in{' '}
            <strong className="text-white">Settings</strong>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">4. Availability</h2>
          <p>
            GymBroz is provided &ldquo;as is&rdquo; without warranties of uninterrupted availability.
            Local offline SQLite storage ensures your workout logs remain accessible on your device
            even without network connectivity.
          </p>
        </section>
      </div>
    </article>
  );
}
