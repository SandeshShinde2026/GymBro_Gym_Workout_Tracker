'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      id="site-header"
      className={`fixed top-0 inset-x-0 z-50 transition-colors duration-state-change ease-out border-b ${
        scrolled
          ? 'bg-surface/90 backdrop-blur-md border-outline'
          : 'border-transparent'
      }`}
    >
      <div className="max-w-[1280px] mx-auto px-5 md:px-6 h-16 md:h-20 flex items-center justify-between gap-4">
        {/* Left: Logo + Wordmark */}
        <Link
          href="/#top"
          className="flex items-center gap-2.5 md:gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan rounded-DEFAULT"
        >
          <Image
            src="/gymbro-icon.png"
            alt="GymBroz Logo"
            width={36}
            height={36}
            className="w-8 h-8 md:w-9 md:h-9 object-contain mix-blend-lighten rounded-sm"
          />
          <span className="font-headline text-headline-sm text-on-surface tracking-tight">
            GymBroz
          </span>
        </Link>

        {/* Center: Desktop Nav Links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8">
          <Link
            href="/#features"
            className="font-label text-label-lg text-on-surface-muted hover:text-on-surface transition-colors duration-state-change"
          >
            Features
          </Link>
          <Link
            href="/#how-it-works"
            className="font-label text-label-lg text-on-surface-muted hover:text-on-surface transition-colors duration-state-change"
          >
            How it works
          </Link>
          <Link
            href="/#progress"
            className="font-label text-label-lg text-on-surface-muted hover:text-on-surface transition-colors duration-state-change"
          >
            Progress
          </Link>
          <Link
            href="/#community"
            className="font-label text-label-lg text-on-surface-muted hover:text-on-surface transition-colors duration-state-change"
          >
            Community
          </Link>
        </nav>

        {/* Right: CTA + Mobile Hamburger */}
        <div className="flex items-center gap-3">
          <Link
            href="/#download"
            className="hidden sm:inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-DEFAULT bg-primary hover:bg-primary-hover text-on-primary transition-colors duration-state-change ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
          >
            <span className="font-label text-label-lg">Download App</span>
          </Link>

          <button
            id="mobile-menu-toggle"
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface-card hover:bg-surface-elevated border border-outline text-on-surface transition-colors duration-state-change ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {menuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div
          id="mobile-menu"
          className="md:hidden bg-surface-secondary border-b border-outline px-5 py-4"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-3">
            <Link
              href="/#features"
              onClick={() => setMenuOpen(false)}
              className="font-label text-label-lg text-on-surface py-1.5"
            >
              Features
            </Link>
            <Link
              href="/#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="font-label text-label-lg text-on-surface py-1.5"
            >
              How it works
            </Link>
            <Link
              href="/#progress"
              onClick={() => setMenuOpen(false)}
              className="font-label text-label-lg text-on-surface py-1.5"
            >
              Progress
            </Link>
            <Link
              href="/#community"
              onClick={() => setMenuOpen(false)}
              className="font-label text-label-lg text-on-surface py-1.5"
            >
              Community
            </Link>
            <Link
              href="/#download"
              onClick={() => setMenuOpen(false)}
              className="mt-1 inline-flex items-center justify-center w-full px-5 py-3 rounded-DEFAULT bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg"
            >
              Download GymBroz
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
