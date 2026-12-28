import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — GymBroz',
  description:
    'Privacy Policy for GymBroz: how we handle account, workout, Apple HealthKit, and Android Health Connect data.',
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
      <div className="mb-10 space-y-3 border-b border-white/10 pb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-[#5CA0FF]">
          Legal &amp; Compliance
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Privacy Policy — GymBroz
        </h1>
        <p className="text-sm text-[#9AA4B8]">Effective Date: December 23, 2026</p>
      </div>

      <div className="space-y-8 text-sm leading-relaxed text-[#C7D0E0] sm:text-base">
        <p>
          GymBroz (<code className="text-white">com.svnate.gymbro</code>) is designed as a
          privacy-first strength training journal and step tracker. We collect only the minimum data
          needed to store, synchronize, and analyze your workouts and daily movement across your
          devices.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">1. Data We Collect</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-white">Account Information:</strong> Email address, display
              name, and optional <code className="text-white">@username</code> used for
              authentication (Email, Google Sign-In, or Sign in with Apple), profile sync, and
              GymBroz friend discovery.
            </li>
            <li>
              <strong className="text-white">Training Data:</strong> Workout sessions, exercises,
              sets, weights, repetitions, personal records, workout templates, weekly plans, fitness
              goals, and optional body weight measurements.
            </li>
            <li>
              <strong className="text-white">Health &amp; Activity Data (Steps):</strong>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#9AA4B8]">
                <li>
                  <strong className="text-white">iOS (Apple HealthKit &amp; CoreMotion):</strong>{' '}
                  With your explicit permission, GymBroz reads your daily and recent step count (
                  <code className="text-white">HKQuantityTypeIdentifierStepCount</code>) from Apple
                  HealthKit and uses CoreMotion (<code className="text-white">CMPedometer</code>)
                  for live foreground step updates.
                </li>
                <li>
                  <strong className="text-white">
                    Android (Health Connect &amp; Physical Activity Sensor):
                  </strong>{' '}
                  With your explicit permission, GymBroz reads and writes daily step counts (
                  <code className="text-white">StepsRecord</code>) via Android Health Connect and
                  reads your device&apos;s built-in hardware step counter (
                  <code className="text-white">ACTIVITY_RECOGNITION</code>).
                </li>
              </ul>
            </li>
            <li>
              <strong className="text-white">Preferences:</strong> Preferred weight unit (
              <code className="text-white">kg</code>/<code className="text-white">lbs</code>),
              height, timezone, daily step goal, and notification settings.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">2. How Health &amp; Step Data Is Used</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              HealthKit, CoreMotion, Health Connect, and step-sensor data are used{' '}
              <strong className="text-white">strictly</strong> to display your daily step progress,
              streaks, and workout/step comparisons with accepted GymBros.
            </li>
            <li>
              <strong className="text-white">No Advertising or Data Brokers:</strong> GymBroz{' '}
              <strong className="text-white">never</strong> uses Apple HealthKit or Android Health
              Connect data for advertising, marketing, profiling, or sale/transfer to third-party
              data brokers.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">3. Social Sharing (GymBros)</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              You control whether your stats are shared via the{' '}
              <strong className="text-white">Share Stats with GymBros</strong> toggle in Profile
              Settings.
            </li>
            <li>
              Only users you explicitly accept as <strong className="text-white">GymBros</strong> can
              view your shared training metrics and daily step totals. You may remove, block, or
              report any user at any time.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">4. Storage, Security &amp; Retention</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Data is stored locally in SQLite on your device for offline use and synchronized over
              HTTPS to Supabase PostgreSQL protected by Row Level Security (RLS).
            </li>
            <li>
              Authentication tokens are stored securely on-device via Expo SecureStore (iOS Keychain
              / Android Keystore).
            </li>
            <li>Data is retained until you delete individual records or delete your account.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">
            5. Your Rights: Export &amp; Account Deletion
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-white">Data Export:</strong> Export all of your local
              workout, PR, goal, weekly plan, and body weight data as JSON anytime from{' '}
              <strong className="text-white">Settings → Export Personal Data</strong>.
            </li>
            <li>
              <strong className="text-white">In-App Account Deletion:</strong> Permanently delete
              your account and all associated local and cloud records from{' '}
              <strong className="text-white">Settings → Delete Account</strong>.
            </li>
            <li>
              <strong className="text-white">External Deletion Request:</strong> If you no longer
              have the app installed, email{' '}
              <a
                href="mailto:support@svnate.com?subject=GymBroz%20Account%20Deletion%20Request"
                className="text-[#5CA0FF] underline"
              >
                support@svnate.com
              </a>{' '}
              with your registered account email or visit our{' '}
              <Link href="/support" className="text-[#5CA0FF] underline">
                Support &amp; Data Deletion
              </Link>{' '}
              page to request complete account deletion within 7 days.
            </li>
          </ul>
        </section>
      </div>
    </article>
  );
}
