import Image from 'next/image';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-surface border-t border-outline py-10 md:py-16">
      <div className="max-w-[1280px] mx-auto px-5 md:px-6 flex flex-col gap-6 md:gap-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* GymBroz Logo */}
          <Link href="/#top" className="flex items-center gap-2.5 md:gap-3">
            <Image
              src="/gymbro-icon.png"
              alt="GymBroz Logo"
              width={32}
              height={32}
              className="w-7 h-7 md:w-8 md:h-8 object-contain mix-blend-lighten rounded-sm"
            />
            <span className="font-headline text-title-md md:text-headline-sm text-on-surface">
              GymBroz
            </span>
          </Link>

          {/* Navigation & Legal Links */}
          <nav
            aria-label="Footer Navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-label-md md:text-label-lg text-on-surface-muted"
          >
            <Link href="/#features" className="hover:text-on-surface transition-colors">
              Features
            </Link>
            <Link href="/#how-it-works" className="hover:text-on-surface transition-colors">
              About
            </Link>
            <Link href="/support" className="hover:text-on-surface transition-colors">
              Support
            </Link>
            <Link href="/privacy" className="hover:text-on-surface transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-on-surface transition-colors">
              Terms of Service
            </Link>
            <Link href="/admin" className="hover:text-on-surface transition-colors">
              Admin
            </Link>
          </nav>

          {/* Social Links */}
          <div className="flex items-center gap-2.5 md:gap-3">
            <Link
              href="/support"
              aria-label="GymBroz Support"
              className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                support_agent
              </span>
            </Link>
            <Link
              href="/#download"
              aria-label="Download GymBroz"
              className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                share
              </span>
            </Link>
          </div>
        </div>

        <div className="pt-4 md:pt-6 border-t border-outline-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-body-sm text-on-surface-muted">
          <p>© {new Date().getFullYear()} GymBroz Inc. All rights reserved.</p>
          <p>Built for iOS &amp; Android athletes.</p>
        </div>
      </div>
    </footer>
  );
}
