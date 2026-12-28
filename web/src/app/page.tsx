'use client';

import { useEffect, useState } from 'react';
import {
  AnimatedNumber,
  ScrollProgressBar,
  useInViewOnce,
} from '@/components/ScrollStoryPrimitives';

type FeatureTab = 'tracking' | 'prs' | 'analytics' | 'library';
type AnalyticsTab = 'volume' | 'muscles' | 'repzones';
type VolumeRange = 'weekly' | 'monthly';
type MuscleFilter = 'All' | 'Chest' | 'Back' | 'Legs';

const EXERCISES = [
  { name: 'Incline Dumbbell Press', muscle: 'Chest' as const, sets: '4 × 8–10' },
  { name: 'Weighted Pull-Ups', muscle: 'Back' as const, sets: '3 × 8' },
  { name: 'Barbell Back Squat', muscle: 'Legs' as const, sets: '4 × 5' },
  { name: 'Cable Chest Fly', muscle: 'Chest' as const, sets: '3 × 12' },
];

const STORY_BEATS = [
  {
    id: 0,
    tag: '01 · Lock In',
    title: 'Dial in your working weight',
    desc: 'Start with controlled warm-up and working sets — 0.5 kg / 1 lb precision increments.',
    duration: '18:40',
    status: 'In Progress',
    activeSet: 2,
  },
  {
    id: 1,
    tag: '02 · Overload',
    title: 'Push past last session',
    desc: 'Hit 38 kg × 8 on Set 4 while GymBroz tracks rest and compares against your history.',
    duration: '36:12',
    status: 'PR Pace',
    activeSet: 4,
  },
  {
    id: 2,
    tag: '03 · Complete',
    title: 'Finish strong, auto-saved',
    desc: 'Every exercise, weight, repetition and set locked into your logbook in 52:18.',
    duration: '52:18',
    status: 'Completed',
    activeSet: 4,
  },
];

const FAQS = [
  {
    q: 'What is GymBroz?',
    a: 'GymBroz is a gym workout tracker and daily step-counting app for iOS and Android. It lets you log workouts offline-first, detect personal records automatically, track daily steps via Apple HealthKit and Android Health Connect, and compare progress with your GymBros.',
    defaultOpen: true,
  },
  {
    q: 'Is GymBroz completely free?',
    a: 'Yes. GymBroz is 100% free to use with no subscriptions, no paywalls, and no ads. All workout logging, analytics, step tracking, and GymBroz comparison features are included.',
  },
  {
    q: 'Does GymBroz work offline at the gym?',
    a: 'Yes. Workouts, sets, custom exercises, and body weight entries are saved locally on your device first so you can log without Wi-Fi or cell signal, and automatically sync to the cloud when you reconnect.',
  },
  {
    q: 'How does daily step tracking work?',
    a: 'On iOS, GymBroz syncs with Apple HealthKit and CoreMotion; on Android, it combines your device hardware step sensor with Google Health Connect so your daily step counts stay accurate even when the app is closed.',
  },
  {
    q: 'Can I add custom exercises and weekly plans?',
    a: 'Yes. Alongside the built-in exercise library, you can create custom exercises, set up your 7-day weekly split, and get automatic personal record (PR) detection for every lift.',
  },
  {
    q: 'Can I connect and compare with friends?',
    a: 'Yes. Add your friends as GymBros to compare daily and weekly step leaderboards, workout consistency, and lift stats side by side.',
  },
  {
    q: 'Can I export or delete my data?',
    a: "Yes. You can export your personal data as JSON anytime or permanently delete your account and all associated cloud data directly from the app's Settings screen.",
  },
];

const VOLUME_BARS: Record<
  VolumeRange,
  { label: string; pct: string; value: string; highlight?: boolean }[]
> = {
  weekly: [
    { label: 'W1', pct: '48%', value: '9.4t' },
    { label: 'W2', pct: '58%', value: '10.8t' },
    { label: 'W3', pct: '66%', value: '11.9t' },
    { label: 'W4', pct: '74%', value: '12.6t' },
    { label: 'W5', pct: '84%', value: '13.5t' },
    { label: 'W6', pct: '96%', value: '14.3t', highlight: true },
  ],
  monthly: [
    { label: 'Jul', pct: '52%', value: '48.2t' },
    { label: 'Aug', pct: '61%', value: '54.6t' },
    { label: 'Sep', pct: '70%', value: '59.1t' },
    { label: 'Oct', pct: '79%', value: '63.0t' },
    { label: 'Nov', pct: '88%', value: '66.2t' },
    { label: 'Dec', pct: '98%', value: '68.4t', highlight: true },
  ],
};

export default function HomePage() {
  const [featureTab, setFeatureTab] = useState<FeatureTab>('tracking');
  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('volume');
  const [volumeRange, setVolumeRange] = useState<VolumeRange>('weekly');
  const [muscleFilter, setMuscleFilter] = useState<MuscleFilter>('All');
  const [activeBarIdx, setActiveBarIdx] = useState<number>(5);
  const [storyBeat, setStoryBeat] = useState<number>(2);
  const [heroMounted, setHeroMounted] = useState(false);

  const [featuresRef, featuresInView] = useInViewOnce<HTMLElement>(0.15);
  const [grindRef, grindInView] = useInViewOnce<HTMLElement>(0.18);
  const [prsRef, prsInView] = useInViewOnce<HTMLElement>(0.18);
  const [progressRef, progressInView] = useInViewOnce<HTMLElement>(0.18);
  const [communityRef, communityInView] = useInViewOnce<HTMLElement>(0.18);
  const [workflowRef, workflowInView] = useInViewOnce<HTMLElement>(0.2);
  const [faqRef, faqInView] = useInViewOnce<HTMLElement>(0.15);

  useEffect(() => {
    const id = requestAnimationFrame(() => setHeroMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const filteredExercises =
    muscleFilter === 'All'
      ? EXERCISES.slice(0, 3)
      : EXERCISES.filter((ex) => ex.muscle === muscleFilter);

  const currentBeat = STORY_BEATS[storyBeat];

  return (
    <>
      <ScrollProgressBar />

      {/* PROLOGUE: HERO — Frameless Live Session Telemetry */}
      <section className="relative pt-24 pb-16 sm:pt-28 md:pt-36 md:pb-24 lg:pt-40 lg:pb-28 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[560px]"
          style={{
            background:
              'radial-gradient(ellipse 60% 45% at 68% 0%, rgba(49, 94, 251, 0.11) 0%, transparent 70%)',
          }}
        />

        <div className="relative max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Hero Copy (Primary Focal Point) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="animate-hero-enter inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-label-md text-on-surface-muted">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-cyan animate-pulse" />
              <span>Chapter 00 · iOS &amp; Android Strength Journal</span>
            </div>

            <h1 className="animate-hero-enter font-display text-[38px] sm:text-[52px] lg:text-[64px] xl:text-[68px] leading-[1.06] tracking-[-0.03em] font-bold text-on-surface text-balance">
              Train harder.
              <br />
              <span className="text-primary">Track smarter.</span>
              <br />
              Grow stronger.
            </h1>

            <p className="animate-hero-enter-delay-1 font-body text-body-md sm:text-body-lg text-on-surface-muted max-w-[520px] text-pretty">
              Your workouts, personal records and progress. Everything you need to become stronger,
              in one place.
            </p>

            <div className="animate-hero-enter-delay-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
              <a
                href="#download"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-DEFAULT bg-primary hover:bg-primary-hover text-on-primary shadow-[0_12px_32px_-8px_rgba(49,94,251,0.5)] hover:shadow-[0_16px_36px_-6px_rgba(49,94,251,0.65)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
              >
                <span className="font-label text-label-lg">Download GymBroz</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </a>
            </div>

            <div className="animate-hero-enter-delay-2 hidden sm:flex flex-wrap items-center gap-x-7 gap-y-2 pt-4 border-t border-white/[0.07]">
              <div className="flex items-center gap-2 text-on-surface-muted">
                <span
                  className="material-symbols-outlined text-[17px] text-accent-cyan"
                  aria-hidden="true"
                >
                  phone_iphone
                </span>
                <span className="font-body text-body-sm">iOS &amp; Android</span>
              </div>
              <div className="flex items-center gap-2 text-on-surface-muted">
                <span
                  className="material-symbols-outlined text-[17px] text-accent-cyan"
                  aria-hidden="true"
                >
                  bolt
                </span>
                <span className="font-body text-body-sm">Automatic PR Detection</span>
              </div>
              <div className="flex items-center gap-2 text-on-surface-muted">
                <span
                  className="material-symbols-outlined text-[17px] text-accent-cyan"
                  aria-hidden="true"
                >
                  monitoring
                </span>
                <span className="font-body text-body-sm">Volume &amp; Rep-Zone Analytics</span>
              </div>
            </div>
          </div>

          {/* Secondary Supporting Telemetry (5 cols) */}
          <div className="lg:col-span-5 relative animate-hero-enter-delay-2">
            <div className="relative flex flex-col gap-5 lg:pl-6 lg:border-l lg:border-white/[0.07]">
              {/* Secondary Telemetry Header */}
              <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div>
                  <div className="inline-flex items-center gap-2 text-label-sm uppercase tracking-wider text-accent-cyan mb-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-cyan animate-pulse" />
                    <span>Today · Push Day A</span>
                  </div>
                  <p className="font-headline text-2xl sm:text-3xl font-semibold tracking-tight text-on-surface tabular-nums">
                    <AnimatedNumber value={14280} active={heroMounted} />
                    <span className="text-sm sm:text-base font-normal text-on-surface-muted ml-1">
                      kg
                    </span>
                  </p>
                  <p className="font-body text-label-md text-on-surface-muted mt-0.5">
                    Session Volume Logged
                  </p>
                </div>

                <div className="flex items-center gap-5 tabular-nums">
                  <div className="border-l border-white/10 pl-4">
                    <p className="font-label text-label-sm text-on-surface-muted">Workouts</p>
                    <p className="font-headline text-lg font-semibold text-on-surface mt-0.5">
                      4<span className="text-xs text-on-surface-muted font-normal"> / 5</span>
                    </p>
                  </div>
                  <div className="border-l border-white/10 pl-4">
                    <p className="font-label text-label-sm text-on-surface-muted">New PRs</p>
                    <p className="font-headline text-lg font-semibold text-accent-cyan mt-0.5">
                      +<AnimatedNumber value={3} active={heroMounted} duration={700} />
                    </p>
                  </div>
                </div>
              </div>

              {/* Vertical Glowing Lift Timeline */}
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-title text-label-lg text-on-surface">
                      Barbell Bench Press
                    </p>
                    <p className="font-body text-label-md text-on-surface-muted">
                      Chest · 4 sets logged
                    </p>
                  </div>
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 text-label-sm uppercase tracking-wider text-accent-cyan font-semibold"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      emoji_events
                    </span>
                    New PR
                  </span>
                </div>

                <div className="relative pl-6 flex flex-col gap-3 tabular-nums">
                  <div
                    aria-hidden="true"
                    className="absolute left-[6px] top-2 bottom-2 w-px bg-gradient-to-b from-success/60 via-primary/60 to-accent-cyan"
                  />

                  <div className="relative flex items-center justify-between text-label-md">
                    <span className="absolute -left-6 w-3 h-3 rounded-full bg-surface border-2 border-success" />
                    <span className="text-on-surface-muted">Set 1</span>
                    <span className="font-medium text-on-surface">90 kg × 8</span>
                  </div>

                  <div className="relative flex items-center justify-between text-label-md">
                    <span className="absolute -left-6 w-3 h-3 rounded-full bg-surface border-2 border-success" />
                    <span className="text-on-surface-muted">Set 2</span>
                    <span className="font-medium text-on-surface">100 kg × 6</span>
                  </div>

                  <div className="relative flex items-center justify-between text-body-sm">
                    <span className="absolute -left-6 w-3 h-3 rounded-full bg-accent-cyan shadow-[0_0_12px_#08A5FF]" />
                    <span className="text-accent-cyan font-semibold">Set 3 · Peak</span>
                    <span className="font-headline font-semibold text-on-surface">105 kg × 5</span>
                  </div>
                </div>
              </div>

              {/* Open Minimal Intensity Spectrum */}
              <div className="pt-4 border-t border-white/[0.08]">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="font-label text-label-md text-on-surface-muted">
                    Weekly Intensity
                  </span>
                  <span className="font-label text-label-sm text-accent-cyan tabular-nums">
                    +<AnimatedNumber value={12.4} decimals={1} active={heroMounted} suffix="%" />
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-2 items-end h-10">
                  {[
                    { h: '32%', cls: 'bg-white/15' },
                    { h: '64%', cls: 'bg-primary/75' },
                    { h: '28%', cls: 'bg-white/15' },
                    { h: '82%', cls: 'bg-primary' },
                    { h: '62%', cls: 'bg-primary/85' },
                    { h: '100%', cls: 'bg-gradient-to-t from-primary to-accent-cyan' },
                    { h: '40%', cls: 'bg-white/15' },
                  ].map((b, i) => (
                    <div
                      key={i}
                      className={`rounded-t-sm transition-all duration-700 ease-out ${b.cls}`}
                      style={{
                        height: heroMounted ? b.h : '12%',
                        transitionDelay: `${180 + i * 65}ms`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 01: FEATURE OVERVIEW — The Foundation */}
      <section
        id="features"
        ref={featuresRef}
        className="border-t border-white/[0.06] py-16 md:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-8">
          <div
            className={`max-w-[680px] mb-8 md:mb-14 transition-all duration-700 ${
              featuresInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <p className="font-label text-label-sm uppercase text-accent-cyan mb-2.5">
              Chapter 01 · The Foundation
            </p>
            <h2 className="font-display text-headline-lg-mobile md:text-display-lg text-on-surface text-balance">
              Everything you need to level up.
            </h2>
          </div>

          {/* Mobile: Interactive Pill Tab Selector */}
          <div className="md:hidden">
            <div
              role="tablist"
              aria-label="Core Features"
              className="flex gap-2 overflow-x-auto no-scrollbar pb-4"
            >
              {(
                [
                  ['tracking', 'Workout Tracking'],
                  ['prs', 'Auto PRs'],
                  ['analytics', 'Analytics'],
                  ['library', 'Exercise Library'],
                ] as const
              ).map(([key, label]) => {
                const active = featureTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFeatureTab(key)}
                    className={`shrink-0 px-4 py-2 rounded-full font-label text-label-md transition-all ${
                      active
                        ? 'bg-primary text-on-primary shadow-[0_6px_20px_-4px_rgba(49,94,251,0.6)]'
                        : 'bg-white/[0.04] border border-white/10 text-on-surface-muted'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="glass-surface rounded-xl p-5">
              {featureTab === 'tracking' && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      Workout Tracking
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-muted mt-1">
                      Log exercises, individual sets, weights and repetitions.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/[0.08] flex flex-col divide-y divide-white/[0.06] text-label-md tabular-nums">
                    <div className="flex justify-between text-on-surface-muted pb-2">
                      <span className="font-semibold text-on-surface">Romanian Deadlift</span>
                      <span>3 Sets</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-on-surface-muted">Set 1</span>
                      <span>110 kg × 10</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-on-surface-muted">Set 2</span>
                      <span>120 kg × 8</span>
                    </div>
                    <div className="flex justify-between pt-2 text-accent-cyan font-semibold">
                      <span>Set 3</span>
                      <span>125 kg × 8</span>
                    </div>
                  </div>
                </div>
              )}

              {featureTab === 'prs' && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      Automatic Personal Records
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-muted mt-1">
                      Automatically identify new personal records for individual exercises.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-4 tabular-nums">
                    <div>
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-accent-cyan text-on-accent-cyan font-label text-label-sm mb-1.5">
                        NEW PR
                      </span>
                      <p className="font-title text-title-md text-on-surface">Back Squat</p>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Previous: 135 kg × 5
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-headline text-headline-md text-accent-cyan">
                        <AnimatedNumber
                          value={142.5}
                          decimals={1}
                          active={featuresInView}
                          suffix=" kg"
                        />
                      </p>
                      <p className="font-label text-label-md text-success">+7.5 kg</p>
                    </div>
                  </div>
                </div>
              )}

              {featureTab === 'analytics' && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      Progress Analytics
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-muted mt-1">
                      Understand workout volume, training consistency and strength progression.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/[0.08]">
                    <div className="flex justify-between mb-2">
                      <span className="font-label text-label-md text-on-surface-muted">
                        30-Day Volume
                      </span>
                      <span className="font-label text-label-md text-accent-cyan tabular-nums">
                        <AnimatedNumber value={68420} active={featuresInView} suffix=" kg" />
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 280 60"
                      className="w-full h-16"
                      role="img"
                      aria-label="30-Day Volume Trend chart"
                    >
                      <defs>
                        <linearGradient id="mobVolGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#08A5FF" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="#08A5FF" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <polygon
                        fill="url(#mobVolGrad)"
                        points="4,46 48,38 92,40 136,28 180,24 224,14 276,8 276,56 4,56"
                      />
                      <polyline
                        fill="none"
                        stroke="#08A5FF"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`svg-draw-line ${featuresInView ? 'is-drawn' : ''}`}
                        points="4,46 48,38 92,40 136,28 180,24 224,14 276,8"
                      />
                      <circle cx="276" cy="8" r="4" fill="#315EFB" stroke="#08A5FF" strokeWidth="2" />
                    </svg>
                  </div>
                </div>
              )}

              {featureTab === 'library' && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      Exercise Library
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-muted mt-1">
                      Explore exercises and organize your training sessions.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/[0.08] flex flex-col divide-y divide-white/[0.06]">
                    <div className="flex justify-between py-2 text-body-sm">
                      <span>Incline Dumbbell Press</span>
                      <span className="text-accent-cyan">Chest</span>
                    </div>
                    <div className="flex justify-between pt-2 text-body-sm">
                      <span>Weighted Pull-Ups</span>
                      <span className="text-accent-cyan">Back</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Desktop: Asymmetrical Bento Grid */}
          <div className="hidden md:grid grid-cols-12 gap-6 items-stretch">
            <article
              className={`col-span-12 lg:col-span-7 glass-surface-interactive rounded-xl p-7 lg:p-8 flex flex-col justify-between gap-6 transition-all duration-700 ${
                featuresInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-label text-label-sm uppercase text-accent-cyan">
                    01 · Logging
                  </span>
                  <h3 className="font-headline text-headline-md text-on-surface mt-1">
                    Workout Tracking
                  </h3>
                  <p className="font-body text-body-md text-on-surface-muted mt-1.5 max-w-[440px]">
                    Log exercises, individual sets, weights and repetitions.
                  </p>
                </div>
                <span
                  className="material-symbols-outlined text-[24px] text-accent-cyan/80"
                  aria-hidden="true"
                >
                  fitness_center
                </span>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex flex-col divide-y divide-white/[0.06] text-label-md tabular-nums">
                <div className="flex items-center justify-between pb-2.5 text-on-surface-muted">
                  <span className="font-semibold text-on-surface">Romanian Deadlift</span>
                  <span className="text-label-sm uppercase tracking-wider">3 Working Sets</span>
                </div>
                <div className="grid grid-cols-3 py-2 text-on-surface-muted text-label-sm uppercase">
                  <span>Set</span>
                  <span>Weight</span>
                  <span className="text-right">Reps</span>
                </div>
                <div
                  className={`grid grid-cols-3 items-center py-2.5 text-on-surface transition-all duration-500 delay-150 ${
                    featuresInView ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-3'
                  }`}
                >
                  <span className="text-on-surface-muted">01</span>
                  <span>110 kg</span>
                  <span className="text-right text-accent-cyan font-semibold">10</span>
                </div>
                <div
                  className={`grid grid-cols-3 items-center pt-2.5 text-on-surface transition-all duration-500 delay-300 ${
                    featuresInView ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-3'
                  }`}
                >
                  <span className="text-on-surface-muted">02</span>
                  <span>120 kg</span>
                  <span className="text-right text-accent-cyan font-semibold">8</span>
                </div>
              </div>
            </article>

            <article
              className={`col-span-12 md:col-span-6 lg:col-span-5 glass-surface-interactive rounded-xl p-7 lg:p-8 flex flex-col justify-between gap-6 transition-all duration-700 delay-100 ${
                featuresInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-label text-label-sm uppercase text-accent-cyan">
                    02 · Milestones
                  </span>
                  <h3 className="font-headline text-headline-md text-on-surface mt-1">
                    Automatic Personal Records
                  </h3>
                  <p className="font-body text-body-md text-on-surface-muted mt-1.5">
                    Automatically identify new personal records for individual exercises.
                  </p>
                </div>
                <span
                  className="material-symbols-outlined text-[24px] text-accent-cyan/80"
                  aria-hidden="true"
                >
                  emoji_events
                </span>
              </div>

              <div className="pt-5 border-t border-white/[0.08] flex items-end justify-between gap-4 tabular-nums">
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-cyan text-on-accent-cyan font-label text-label-sm mb-2">
                    NEW PR
                  </span>
                  <p className="font-title text-title-md text-on-surface">Back Squat</p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Previous: 135 kg × 5
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-headline text-3xl font-bold text-accent-cyan tracking-tight">
                    <AnimatedNumber
                      value={142.5}
                      decimals={1}
                      active={featuresInView}
                      suffix=" kg"
                    />
                  </p>
                  <p className="font-label text-label-md text-success mt-0.5">+7.5 kg (+5.5%)</p>
                </div>
              </div>
            </article>

            <article
              className={`col-span-12 md:col-span-6 lg:col-span-5 glass-surface-interactive rounded-xl p-7 lg:p-8 flex flex-col justify-between gap-6 transition-all duration-700 delay-150 ${
                featuresInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-label text-label-sm uppercase text-accent-cyan">
                    03 · Telemetry
                  </span>
                  <h3 className="font-headline text-headline-md text-on-surface mt-1">
                    Progress Analytics
                  </h3>
                  <p className="font-body text-body-md text-on-surface-muted mt-1.5">
                    Understand workout volume, training consistency and strength progression.
                  </p>
                </div>
                <span
                  className="material-symbols-outlined text-[24px] text-accent-cyan/80"
                  aria-hidden="true"
                >
                  query_stats
                </span>
              </div>

              <div className="pt-4 border-t border-white/[0.08]">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-label text-label-md text-on-surface-muted">
                    30-Day Volume Trend
                  </span>
                  <span className="font-label text-label-md text-accent-cyan tabular-nums">
                    <AnimatedNumber value={68420} active={featuresInView} suffix=" kg" />
                  </span>
                </div>
                <svg
                  viewBox="0 0 280 64"
                  className="w-full h-16"
                  role="img"
                  aria-label="30-Day Volume Trend chart"
                >
                  <defs>
                    <linearGradient id="deskVolGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#08A5FF" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#08A5FF" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <polygon
                    fill="url(#deskVolGrad)"
                    className={`transition-opacity duration-700 delay-300 ${
                      featuresInView ? 'opacity-100' : 'opacity-0'
                    }`}
                    points="4,48 48,40 92,42 136,28 180,24 224,14 276,8 276,60 4,60"
                  />
                  <polyline
                    fill="none"
                    stroke="#08A5FF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`svg-draw-line ${featuresInView ? 'is-drawn' : ''}`}
                    points="4,48 48,40 92,42 136,28 180,24 224,14 276,8"
                  />
                  <circle
                    cx="276"
                    cy="8"
                    r="4.5"
                    fill="#315EFB"
                    stroke="#08A5FF"
                    strokeWidth="2"
                    className={`transition-opacity duration-500 delay-500 ${
                      featuresInView ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </svg>
              </div>
            </article>

            <article
              className={`col-span-12 lg:col-span-7 glass-surface-interactive rounded-xl p-7 lg:p-8 flex flex-col justify-between gap-6 transition-all duration-700 delay-200 ${
                featuresInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-label text-label-sm uppercase text-accent-cyan">
                    04 · Movement Index
                  </span>
                  <h3 className="font-headline text-headline-md text-on-surface mt-1">
                    Exercise Library
                  </h3>
                  <p className="font-body text-body-md text-on-surface-muted mt-1.5">
                    Explore exercises and organize your training sessions.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 bg-white/[0.04] border border-white/10 rounded-full p-1">
                  {(['All', 'Chest', 'Back', 'Legs'] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setMuscleFilter(filter)}
                      className={`px-3 py-1 rounded-full font-label text-label-sm transition-colors ${
                        muscleFilter === filter
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface-muted hover:text-on-surface'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex flex-col divide-y divide-white/[0.06]">
                {filteredExercises.map((ex) => (
                  <div key={ex.name} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent-cyan" />
                      <span className="font-body text-body-md text-on-surface">{ex.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                        {ex.sets}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 font-label text-label-sm text-accent-cyan">
                        {ex.muscle}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* CHAPTER 02: WORKOUT TRACKING — Interactive Story Beats + Open Load Curve */}
      <section ref={grindRef} className="border-t border-white/[0.06] py-16 md:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div
            className={`lg:col-span-6 flex flex-col gap-6 transition-all duration-700 ${
              grindInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            <p className="font-label text-label-sm uppercase text-accent-cyan">
              Chapter 02 · The Grind
            </p>
            <h2 className="font-display text-headline-lg-mobile md:text-display-lg text-on-surface text-balance">
              Every rep counts. Every set matters.
            </h2>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-muted max-w-[500px] text-pretty">
              Take control of your training with detailed workout logging. Track every exercise,
              weight, repetition and set.
            </p>

            {/* Interactive Story Timeline Beats */}
            <div className="flex flex-col divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {STORY_BEATS.map((beat) => {
                const isSelected = storyBeat === beat.id;
                return (
                  <button
                    key={beat.id}
                    type="button"
                    onClick={() => setStoryBeat(beat.id)}
                    className={`text-left py-4 px-3 -mx-3 rounded-lg transition-all duration-200 flex items-start gap-4 ${
                      isSelected ? 'bg-primary/[0.08]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <span
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 transition-all ${
                        isSelected
                          ? 'bg-accent-cyan shadow-[0_0_12px_#08A5FF] scale-125'
                          : 'bg-white/20'
                      }`}
                    />
                    <div>
                      <span
                        className={`font-label text-label-sm uppercase ${
                          isSelected ? 'text-accent-cyan' : 'text-on-surface-muted'
                        }`}
                      >
                        {beat.tag}
                      </span>
                      <p className="font-headline text-title-md text-on-surface mt-0.5">
                        {beat.title}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-muted mt-1">
                        {beat.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Open-Canvas Interactive Load Progression (Zero Boxy Container) */}
          <div
            className={`lg:col-span-6 relative transition-all duration-700 delay-150 ${
              grindInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
            }`}
          >
            <div className="relative flex flex-col gap-6 sm:pl-4 lg:pl-8">
              {/* Open Session Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/[0.08]">
                <div>
                  <p className="font-headline text-2xl font-bold text-on-surface">
                    Upper Body Strength
                  </p>
                  <div className="flex items-center gap-2 text-on-surface-muted mt-1 tabular-nums">
                    <span
                      className="material-symbols-outlined text-[15px] text-accent-cyan"
                      aria-hidden="true"
                    >
                      timer
                    </span>
                    <span className="font-label text-label-md">
                      Duration: {currentBeat.duration}
                    </span>
                  </div>
                </div>
                <span
                  role="status"
                  className={`inline-flex items-center gap-1.5 text-label-sm uppercase tracking-wider font-semibold transition-colors ${
                    currentBeat.id === 2 ? 'text-success' : 'text-accent-cyan'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      currentBeat.id === 2 ? 'bg-success' : 'bg-accent-cyan animate-pulse'
                    }`}
                  />
                  {currentBeat.status}
                </span>
              </div>

              {/* Interactive SVG Load Curve + Floating Set Nodes */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-on-surface">
                    Incline Dumbbell Press
                  </span>
                  <span className="font-label text-label-sm text-accent-cyan">4 Sets</span>
                </div>

                <div className="relative py-2">
                  <svg
                    viewBox="0 0 360 92"
                    className="w-full h-24 overflow-visible"
                    role="img"
                    aria-label="Incline Dumbbell Press set progression"
                  >
                    <defs>
                      <linearGradient id="grindCurveGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#10B981" />
                        <stop offset="65%" stopColor="#315EFB" />
                        <stop offset="100%" stopColor="#08A5FF" />
                      </linearGradient>
                    </defs>
                    {/* Subtle baseline track */}
                    <path
                      d="M 24 68 C 80 68, 90 46, 136 46 C 182 46, 192 46, 238 46 C 284 46, 294 18, 336 18"
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                    {/* Active animated progression curve */}
                    <path
                      d="M 24 68 C 80 68, 90 46, 136 46 C 182 46, 192 46, 238 46 C 284 46, 294 18, 336 18"
                      fill="none"
                      stroke="url(#grindCurveGrad)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      style={{
                        strokeDasharray: 420,
                        strokeDashoffset:
                          !grindInView
                            ? 420
                            : currentBeat.activeSet === 2
                              ? 260
                              : 0,
                        transition: 'stroke-dashoffset 700ms cubic-bezier(0.2, 0.8, 0.2, 1)',
                      }}
                    />
                    {[
                      { set: 1, x: 24, y: 68 },
                      { set: 2, x: 136, y: 46 },
                      { set: 3, x: 238, y: 46 },
                      { set: 4, x: 336, y: 18 },
                    ].map((pt) => {
                      const done = pt.set <= currentBeat.activeSet;
                      const isPeak = pt.set === 4 && currentBeat.activeSet === 4;
                      return (
                        <g key={pt.set}>
                          {isPeak && (
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r="11"
                              fill="rgba(8, 165, 255, 0.22)"
                              className="animate-pulse"
                            />
                          )}
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isPeak ? 6 : 5}
                            fill={done ? (isPeak ? '#08A5FF' : '#10B981') : '#0D111A'}
                            stroke={done ? '#FFFFFF' : 'rgba(255,255,255,0.25)'}
                            strokeWidth="2"
                            className="transition-all duration-300"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* 4 Open Typographic Set Columns */}
                  <div className="grid grid-cols-4 gap-2 pt-3 tabular-nums">
                    {[
                      { set: 1, w: '34 kg', r: '10 reps' },
                      { set: 2, w: '36 kg', r: '9 reps' },
                      { set: 3, w: '36 kg', r: '8 reps' },
                      { set: 4, w: '38 kg', r: '8 reps' },
                    ].map((row) => {
                      const done = row.set <= currentBeat.activeSet;
                      const isPeak = row.set === 4 && currentBeat.activeSet === 4;
                      return (
                        <div
                          key={row.set}
                          className={`transition-opacity duration-300 ${
                            done ? 'opacity-100' : 'opacity-35'
                          }`}
                        >
                          <p
                            className={`font-label text-label-sm ${
                              isPeak ? 'text-accent-cyan' : 'text-on-surface-muted'
                            }`}
                          >
                            Set {row.set}
                          </p>
                          <p
                            className={`font-headline text-sm sm:text-title-md mt-0.5 ${
                              isPeak ? 'text-accent-cyan font-bold' : 'text-on-surface'
                            }`}
                          >
                            {row.w}
                          </p>
                          <p className="font-body text-label-sm text-on-surface-muted">{row.r}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Next Exercise Hairline Footer */}
              <div className="pt-5 border-t border-white/[0.08] flex items-center justify-between tabular-nums">
                <div>
                  <p className="font-title text-label-lg text-on-surface">Weighted Pull-Ups</p>
                  <p className="font-body text-label-md text-on-surface-muted">
                    3 sets · +15 kg × 8 reps
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-label-sm font-medium transition-colors ${
                    currentBeat.id === 2 ? 'text-success' : 'text-on-surface-muted'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {currentBeat.id === 2 ? 'check_circle' : 'schedule'}
                  </span>
                  {currentBeat.id === 2 ? 'Logged' : 'Up Next'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 03: PERSONAL RECORDS — The Breakthrough */}
      <section
        ref={prsRef}
        className="border-t border-white/[0.06] py-16 md:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-8">
          <div
            className={`max-w-[680px] mb-10 md:mb-14 transition-all duration-700 ${
              prsInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <p className="font-label text-label-sm uppercase text-accent-cyan mb-2.5">
              Chapter 03 · The Breakthrough
            </p>
            <h2 className="font-display text-headline-lg-mobile md:text-display-lg text-on-surface text-balance">
              Your next PR is waiting.
            </h2>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-muted mt-3 text-pretty">
              GymBroz automatically tracks your best performances and helps you understand how much
              stronger you&apos;re getting.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {[
              {
                name: 'Barbell Bench Press',
                sub: '5-Rep Max',
                status: 'NEW PR',
                prev: '100 kg × 5',
                currVal: 105,
                currDecimals: 0,
                currReps: '× 5',
                gain: '+5.0 kg (+5.0%)',
                pct: '92%',
                highlight: true,
                delay: 'delay-0',
              },
              {
                name: 'Conventional Deadlift',
                sub: '3-Rep Max',
                status: 'NEW PR',
                prev: '175 kg × 3',
                currVal: 182.5,
                currDecimals: 1,
                currReps: '× 3',
                gain: '+7.5 kg (+4.3%)',
                pct: '88%',
                highlight: true,
                delay: 'delay-100',
              },
              {
                name: 'Overhead Press',
                sub: '8-Rep Max',
                status: 'TRACKED',
                prev: '57.5 kg × 8',
                currVal: 60,
                currDecimals: 0,
                currReps: '× 8',
                gain: '+2.5 kg (+4.3%)',
                pct: '76%',
                highlight: false,
                delay: 'delay-200',
              },
            ].map((pr) => (
              <article
                key={pr.name}
                className={`glass-surface-interactive rounded-xl p-6 flex flex-col justify-between gap-6 transition-all duration-700 ${pr.delay} ${
                  prsInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-headline text-title-md md:text-headline-sm text-on-surface">
                      {pr.name}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-muted mt-0.5">{pr.sub}</p>
                  </div>
                  <span
                    role="status"
                    className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                      pr.highlight
                        ? 'bg-accent-cyan text-on-accent-cyan'
                        : 'bg-white/[0.06] border border-white/10 text-on-surface-muted'
                    }`}
                  >
                    {pr.status}
                  </span>
                </div>

                <div className="flex flex-col gap-3 tabular-nums">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <p className="font-label text-label-sm text-on-surface-muted">Previous</p>
                      <p className="font-headline text-title-md text-on-surface-muted mt-0.5">
                        {pr.prev}
                      </p>
                    </div>
                    <span
                      className="material-symbols-outlined text-[18px] text-accent-cyan/70"
                      aria-hidden="true"
                    >
                      trending_flat
                    </span>
                    <div className="text-right">
                      <p
                        className={`font-label text-label-sm ${
                          pr.highlight ? 'text-accent-cyan' : 'text-on-surface-muted'
                        }`}
                      >
                        Current
                      </p>
                      <p className="font-headline text-xl font-bold text-on-surface mt-0.5">
                        <AnimatedNumber
                          value={pr.currVal}
                          decimals={pr.currDecimals}
                          active={prsInView}
                          suffix={` kg ${pr.currReps}`}
                        />
                      </p>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ease-out ${
                        pr.highlight
                          ? 'bg-gradient-to-r from-primary to-accent-cyan'
                          : 'bg-white/30'
                      }`}
                      style={{ width: prsInView ? pr.pct : '0%' }}
                    />
                  </div>
                </div>

                <footer className="pt-3.5 border-t border-white/[0.07] flex items-center justify-between tabular-nums">
                  <span className="font-label text-label-md text-on-surface-muted">
                    Strength Gain
                  </span>
                  <span className="font-label text-label-lg text-success">{pr.gain}</span>
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CHAPTER 04: PROGRESS ANALYTICS — The Pattern */}
      <section id="progress" ref={progressRef} className="border-t border-white/[0.06] py-16 md:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-8">
          <div
            className={`max-w-[680px] mb-8 md:mb-14 transition-all duration-700 ${
              progressInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <p className="font-label text-label-sm uppercase text-accent-cyan mb-2.5">
              Chapter 04 · The Pattern
            </p>
            <h2 className="font-display text-headline-lg-mobile md:text-display-lg text-on-surface text-balance">
              Your progress. Without the guesswork.
            </h2>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-muted mt-3 text-pretty">
              Turn your workouts into meaningful insights. Understand your training patterns and see
              your improvements over time.
            </p>
          </div>

          {/* Mobile: Compact Tabbed Telemetry */}
          <div className="lg:hidden">
            <div
              role="tablist"
              aria-label="Analytics Views"
              className="inline-flex bg-white/[0.04] border border-white/10 rounded-full p-1 mb-5"
            >
              {(
                [
                  ['volume', 'Volume'],
                  ['muscles', 'Muscles'],
                  ['repzones', 'Rep Zones'],
                ] as const
              ).map(([key, label]) => {
                const active = analyticsTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setAnalyticsTab(key)}
                    className={`px-4 py-1.5 rounded-full font-label text-label-md transition-colors ${
                      active ? 'bg-primary text-on-primary' : 'text-on-surface-muted'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="glass-surface rounded-xl p-5">
              {analyticsTab === 'volume' && (
                <div className="flex flex-col gap-5">
                  <div className="grid grid-cols-3 divide-x divide-white/[0.08] tabular-nums">
                    <div className="pr-3">
                      <p className="font-label text-label-sm text-on-surface-muted">Sets</p>
                      <p className="font-headline text-headline-sm text-on-surface mt-0.5">
                        <AnimatedNumber value={142} active={progressInView} />
                      </p>
                    </div>
                    <div className="px-3">
                      <p className="font-label text-label-sm text-on-surface-muted">Volume</p>
                      <p className="font-headline text-headline-sm text-on-surface mt-0.5">
                        <AnimatedNumber
                          value={68.4}
                          decimals={1}
                          active={progressInView}
                          suffix="t"
                        />
                      </p>
                    </div>
                    <div className="pl-3">
                      <p className="font-label text-label-sm text-on-surface-muted">Trend</p>
                      <p className="font-headline text-headline-sm text-accent-cyan mt-0.5">
                        +
                        <AnimatedNumber
                          value={14.2}
                          decimals={1}
                          active={progressInView}
                          suffix="%"
                        />
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-white/[0.08]">
                    <div className="grid grid-cols-6 gap-2.5 items-end h-32">
                      {VOLUME_BARS.weekly.map((bar, i) => (
                        <div
                          key={bar.label}
                          className="flex flex-col items-center gap-1.5 h-full justify-end"
                        >
                          <div
                            className={`w-full rounded-t-sm transition-all duration-700 ease-out ${
                              bar.highlight
                                ? 'bg-gradient-to-t from-primary to-accent-cyan'
                                : i >= 2
                                  ? 'bg-primary/80'
                                  : 'bg-white/15'
                            }`}
                            style={{
                              height: progressInView ? bar.pct : '0%',
                              transitionDelay: `${i * 75}ms`,
                            }}
                          />
                          <span className="font-label text-label-sm text-on-surface-muted">
                            {bar.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {analyticsTab === 'muscles' && (
                <div className="flex flex-col gap-3.5 tabular-nums">
                  {[
                    { name: 'Chest', pct: '28%', color: 'bg-primary', w: '28%' },
                    { name: 'Back', pct: '26%', color: 'bg-accent-cyan', w: '26%' },
                    { name: 'Legs', pct: '24%', color: 'bg-primary/80', w: '24%' },
                    { name: 'Shoulders & Arms', pct: '22%', color: 'bg-white/30', w: '22%' },
                  ].map((m) => (
                    <div key={m.name}>
                      <div className="flex justify-between text-label-md mb-1.5">
                        <span>{m.name}</span>
                        <span className="text-accent-cyan">{m.pct}</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${m.color}`}
                          style={{ width: progressInView ? m.w : '0%' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {analyticsTab === 'repzones' && (
                <div className="flex flex-col gap-4 tabular-nums">
                  <div className="flex h-2.5 w-full rounded-full overflow-hidden gap-0.5">
                    <div className="bg-accent-cyan w-[31%]" />
                    <div className="bg-primary w-[54%]" />
                    <div className="bg-white/25 w-[15%]" />
                  </div>
                  <div className="grid grid-cols-3 gap-3 pt-1">
                    <div>
                      <p className="font-label text-label-sm text-on-surface-muted">1–5 Reps</p>
                      <p className="font-headline text-title-md text-on-surface mt-0.5">31%</p>
                      <p className="font-body text-label-sm text-accent-cyan">Strength</p>
                    </div>
                    <div>
                      <p className="font-label text-label-sm text-on-surface-muted">6–12 Reps</p>
                      <p className="font-headline text-title-md text-on-surface mt-0.5">54%</p>
                      <p className="font-body text-label-sm text-primary">Hypertrophy</p>
                    </div>
                    <div>
                      <p className="font-label text-label-sm text-on-surface-muted">13+ Reps</p>
                      <p className="font-headline text-title-md text-on-surface mt-0.5">15%</p>
                      <p className="font-body text-label-sm text-on-surface-muted">Endurance</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Desktop: 12-Col Analytics Bento */}
          <div className="hidden lg:grid grid-cols-12 gap-6 items-stretch">
            <div
              className={`col-span-7 glass-surface rounded-xl p-7 flex flex-col justify-between gap-6 transition-all duration-700 ${
                progressInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-headline text-headline-sm text-on-surface">Workout Volume</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Weekly &amp; monthly tonnage progression
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-white/[0.04] border border-white/10 rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => setVolumeRange('weekly')}
                    className={`px-3.5 py-1 rounded-full font-label text-label-sm transition-colors ${
                      volumeRange === 'weekly'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    Weekly
                  </button>
                  <button
                    type="button"
                    onClick={() => setVolumeRange('monthly')}
                    className={`px-3.5 py-1 rounded-full font-label text-label-sm transition-colors ${
                      volumeRange === 'monthly'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    Monthly
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <div className="grid grid-cols-6 gap-4 items-end h-48 pt-6 border-b border-white/[0.08] pb-3">
                  {VOLUME_BARS[volumeRange].map((bar, idx) => {
                    const isFocused = activeBarIdx === idx;
                    return (
                      <button
                        key={bar.label}
                        type="button"
                        onMouseEnter={() => setActiveBarIdx(idx)}
                        onFocus={() => setActiveBarIdx(idx)}
                        className="group flex flex-col items-center gap-2 h-full justify-end focus-visible:outline-none"
                      >
                        <span
                          className={`font-label text-label-sm tabular-nums transition-opacity duration-200 ${
                            isFocused
                              ? 'opacity-100 text-accent-cyan'
                              : 'opacity-0 group-hover:opacity-100 text-on-surface-muted'
                          }`}
                        >
                          {bar.value}
                        </span>
                        <div
                          className={`w-full rounded-t-md transition-all duration-700 ease-out ${
                            isFocused || bar.highlight
                              ? 'bg-gradient-to-t from-primary to-accent-cyan shadow-[0_0_24px_-4px_rgba(8,165,255,0.45)]'
                              : idx >= 2
                                ? 'bg-primary/75 group-hover:bg-primary'
                                : 'bg-white/15 group-hover:bg-white/25'
                          }`}
                          style={{
                            height: progressInView ? bar.pct : '0%',
                            transitionDelay: `${idx * 70}ms`,
                          }}
                        />
                        <span
                          className={`font-label text-label-sm ${
                            isFocused || bar.highlight ? 'text-accent-cyan' : 'text-on-surface-muted'
                          }`}
                        >
                          {bar.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-white/[0.08] pt-1 tabular-nums">
                <div className="pr-4">
                  <p className="font-label text-label-sm text-on-surface-muted">Completed Sets</p>
                  <p className="font-headline text-headline-md text-on-surface mt-1">
                    <AnimatedNumber
                      value={volumeRange === 'weekly' ? 142 : 584}
                      active={progressInView}
                    />
                  </p>
                </div>
                <div className="px-5">
                  <p className="font-label text-label-sm text-on-surface-muted">
                    {volumeRange === 'weekly' ? 'Monthly Volume' : '6-Mo Volume'}
                  </p>
                  <p className="font-headline text-headline-md text-on-surface mt-1">
                    <AnimatedNumber
                      value={volumeRange === 'weekly' ? 68.4 : 392.8}
                      decimals={1}
                      active={progressInView}
                      suffix="t"
                    />
                  </p>
                </div>
                <div className="pl-5">
                  <p className="font-label text-label-sm text-on-surface-muted">Strength Trend</p>
                  <p className="font-headline text-headline-md text-accent-cyan mt-1">
                    +
                    <AnimatedNumber
                      value={volumeRange === 'weekly' ? 14.2 : 28.6}
                      decimals={1}
                      active={progressInView}
                      suffix="%"
                    />
                  </p>
                </div>
              </div>
            </div>

            <div
              className={`col-span-5 flex flex-col gap-6 transition-all duration-700 delay-150 ${
                progressInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="glass-surface rounded-xl p-7 flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    Muscle Distribution
                  </h3>
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Last 30 Days
                  </span>
                </div>
                <div className="flex flex-col gap-3.5 tabular-nums">
                  {[
                    {
                      name: 'Chest',
                      pct: '28%',
                      bar: 'bg-gradient-to-r from-primary to-accent-cyan',
                      w: '28%',
                    },
                    { name: 'Back', pct: '26%', bar: 'bg-accent-cyan', w: '26%' },
                    { name: 'Legs', pct: '24%', bar: 'bg-primary', w: '24%' },
                    { name: 'Shoulders & Arms', pct: '22%', bar: 'bg-white/30', w: '22%' },
                  ].map((m, idx) => (
                    <div key={m.name}>
                      <div className="flex justify-between text-label-md mb-1.5">
                        <span className="text-on-surface">{m.name}</span>
                        <span className="text-accent-cyan">{m.pct}</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-900 ease-out ${m.bar}`}
                          style={{
                            width: progressInView ? m.w : '0%',
                            transitionDelay: `${150 + idx * 80}ms`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-surface rounded-xl p-7 flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    Rep-Zone Breakdown
                  </h3>
                  <span className="font-label text-label-sm text-on-surface-muted">142 Sets</span>
                </div>

                <div className="flex h-2.5 w-full rounded-full overflow-hidden gap-0.5 bg-white/[0.05]">
                  <div
                    className="bg-accent-cyan transition-all duration-900 ease-out"
                    style={{ width: progressInView ? '31%' : '0%' }}
                  />
                  <div
                    className="bg-primary transition-all duration-900 ease-out delay-100"
                    style={{ width: progressInView ? '54%' : '0%' }}
                  />
                  <div
                    className="bg-white/25 transition-all duration-900 ease-out delay-200"
                    style={{ width: progressInView ? '15%' : '0%' }}
                  />
                </div>

                <div className="grid grid-cols-3 divide-x divide-white/[0.08] tabular-nums">
                  <div className="pr-3">
                    <p className="font-label text-label-sm text-on-surface-muted">1–5 Reps</p>
                    <p className="font-headline text-title-md text-on-surface mt-0.5">31%</p>
                    <p className="font-body text-label-sm text-accent-cyan">Strength</p>
                  </div>
                  <div className="px-3">
                    <p className="font-label text-label-sm text-on-surface-muted">6–12 Reps</p>
                    <p className="font-headline text-title-md text-on-surface mt-0.5">54%</p>
                    <p className="font-body text-label-sm text-primary">Hypertrophy</p>
                  </div>
                  <div className="pl-3">
                    <p className="font-label text-label-sm text-on-surface-muted">13+ Reps</p>
                    <p className="font-headline text-title-md text-on-surface mt-0.5">15%</p>
                    <p className="font-body text-label-sm text-on-surface-muted">Endurance</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 05: COMMUNITY — The Brotherhood */}
      <section
        id="community"
        ref={communityRef}
        className="border-t border-white/[0.06] py-16 md:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div
            className={`lg:col-span-5 flex flex-col gap-4 transition-all duration-700 ${
              communityInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <p className="font-label text-label-sm uppercase text-accent-cyan">
              Chapter 05 · The Brotherhood
            </p>
            <h2 className="font-display text-headline-lg-mobile md:text-display-lg text-on-surface text-balance">
              Better together. Stronger together.
            </h2>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-muted text-pretty">
              Connect with your gym buddies, compare activity and keep each other motivated.
            </p>
          </div>

          <div
            className={`lg:col-span-7 glass-surface rounded-xl overflow-hidden transition-all duration-700 delay-150 ${
              communityInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.08]">
              <div>
                <h3 className="font-headline text-title-md md:text-headline-sm text-on-surface">
                  Friends Leaderboard
                </h3>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Weekly steps &amp; training sessions
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-primary/20 border border-primary/40 text-accent-cyan font-label text-label-sm">
                This Week
              </span>
            </div>

            <div className="divide-y divide-white/[0.06] tabular-nums">
              {[
                {
                  rank: '1',
                  initials: 'MV',
                  name: 'Marcus Vance',
                  meta: '5 workouts · 2 PRs',
                  steps: 74820,
                  pct: '94%',
                  top: true,
                },
                {
                  rank: '2',
                  initials: 'ER',
                  name: 'Elena Rostova',
                  meta: '4 workouts · 1 PR',
                  steps: 68410,
                  pct: '84%',
                  top: false,
                },
                {
                  rank: '3',
                  initials: 'DB',
                  name: 'Devon Brooks',
                  meta: '4 sessions · 62.1t',
                  steps: 61950,
                  pct: '75%',
                  top: false,
                },
                {
                  rank: '4',
                  initials: 'KT',
                  name: 'Kai Tanaka',
                  meta: '3 sessions · 48.5t',
                  steps: 54290,
                  pct: '64%',
                  top: false,
                  desktopOnly: true,
                },
              ].map((row, idx) => (
                <div
                  key={row.rank}
                  className={`${row.desktopOnly ? 'hidden md:flex' : 'flex'} items-center justify-between gap-4 px-6 py-4 transition-all duration-500 hover:bg-white/[0.025] ${
                    row.top ? 'bg-primary/[0.08] border-l-2 border-l-accent-cyan' : ''
                  } ${communityInView ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}`}
                  style={{ transitionDelay: `${120 + idx * 80}ms` }}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-5 shrink-0 text-center font-headline text-title-md ${
                        row.top ? 'text-accent-cyan' : 'text-on-surface-muted'
                      }`}
                    >
                      {row.rank}
                    </span>
                    <div
                      className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-headline text-label-md ${
                        row.top
                          ? 'bg-gradient-to-br from-primary to-accent-cyan text-on-primary ring-2 ring-accent-cyan/40'
                          : 'bg-white/[0.06] border border-white/10 text-on-surface'
                      }`}
                    >
                      {row.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="font-title text-label-lg text-on-surface truncate">
                        {row.name}
                      </p>
                      <p className="font-body text-label-md text-on-surface-muted">{row.meta}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <p className="font-headline text-title-md text-on-surface">
                      <AnimatedNumber value={row.steps} active={communityInView} />
                    </p>
                    <div className="hidden sm:block w-24 h-1 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ease-out ${
                          row.top ? 'bg-accent-cyan' : 'bg-primary/70'
                        }`}
                        style={{
                          width: communityInView ? row.pct : '0%',
                          transitionDelay: `${200 + idx * 80}ms`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 06: HOW IT WORKS — The Routine */}
      <section id="how-it-works" ref={workflowRef} className="border-t border-white/[0.06] py-16 md:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-8">
          <div
            className={`max-w-[640px] mb-10 md:mb-16 transition-all duration-700 ${
              workflowInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <p className="font-label text-label-sm uppercase text-accent-cyan mb-2.5">
              Chapter 06 · The Routine
            </p>
            <h2 className="font-display text-headline-lg-mobile md:text-display-lg text-on-surface">
              Built for the gym floor.
            </h2>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-5 left-0 h-px bg-gradient-to-r from-primary/70 via-accent-cyan/50 to-transparent transition-all duration-1000 ease-out"
              style={{ width: workflowInView ? '100%' : '0%' }}
            />
            {[
              {
                step: '01',
                title: 'Choose your exercises.',
                desc: 'Pick from our structured exercise library or add your own custom movements in seconds.',
              },
              {
                step: '02',
                title: 'Log your sets.',
                desc: 'Enter weights and reps between sets with one-handed speed and zero visual clutter.',
              },
              {
                step: '03',
                title: 'Track your progress.',
                desc: 'Watch automatic PRs, weekly volume, and strength curves climb session after session.',
              },
            ].map((item, idx) => (
              <div
                key={item.step}
                className={`relative flex flex-col gap-3 transition-all duration-700 ${
                  workflowInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                }`}
                style={{ transitionDelay: `${idx * 140}ms` }}
              >
                <span className="relative z-10 inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-primary/50 text-accent-cyan font-headline text-label-lg tabular-nums shadow-[0_0_20px_-4px_rgba(49,94,251,0.5)]">
                  {item.step}
                </span>
                <h3 className="font-headline text-title-md md:text-headline-sm text-on-surface mt-2">
                  {item.title}
                </h3>
                <p className="font-body text-body-sm md:text-body-md text-on-surface-muted leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EPILOGUE: FAQ */}
      <section ref={faqRef} className="border-t border-white/[0.06] py-16 md:py-24">
        <div
          className={`max-w-[820px] mx-auto px-5 sm:px-6 lg:px-8 transition-all duration-700 ${
            faqInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <div className="mb-8 md:mb-12 md:text-center">
            <p className="font-label text-label-sm uppercase text-accent-cyan mb-2.5">FAQ</p>
            <h2 className="font-display text-headline-lg-mobile md:text-display-lg text-on-surface">
              Frequently asked questions.
            </h2>
          </div>

          <div className="glass-surface rounded-xl divide-y divide-white/[0.07] overflow-hidden">
            {FAQS.map((item) => (
              <details key={item.q} name="faq-group" open={item.defaultOpen} className="group">
                <summary className="flex items-center justify-between gap-4 px-5 py-4 md:px-7 md:py-5 cursor-pointer list-none select-none hover:bg-white/[0.02] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan">
                  <span className="font-title text-title-md text-on-surface">{item.q}</span>
                  <span
                    className="material-symbols-outlined text-[20px] text-on-surface-muted transition-transform duration-200 group-open:rotate-180 group-open:text-accent-cyan"
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </summary>
                <div className="px-5 pb-5 md:px-7 md:pb-6 pt-0">
                  <p className="font-body text-body-sm md:text-body-md text-on-surface-muted leading-relaxed">
                    {item.a}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA — Your Turn */}
      <section
        id="download"
        className="relative overflow-hidden border-t border-white/[0.06] py-16 md:py-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[420px]"
          style={{
            background:
              'radial-gradient(ellipse 55% 50% at 50% 100%, rgba(49, 94, 251, 0.12) 0%, transparent 75%)',
          }}
        />

        <div className="relative max-w-[760px] mx-auto px-5 sm:px-6 text-center flex flex-col items-center gap-6">
          <p className="font-label text-label-sm uppercase text-accent-cyan">Epilogue · Your Turn</p>
          <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
            Your strength journey starts here.
          </h2>
          <p className="font-body text-body-lg text-on-surface-muted max-w-[540px] text-pretty">
            Every workout. Every rep. Every milestone. Track it all with GymBroz.
          </p>

          <div className="w-full sm:w-auto pt-1">
            <a
              href="#download"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-DEFAULT bg-primary hover:bg-primary-hover text-on-primary shadow-[0_14px_34px_-8px_rgba(49,94,251,0.6)] hover:shadow-[0_18px_40px_-6px_rgba(49,94,251,0.75)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                download
              </span>
              <span className="font-label text-label-lg">Get GymBroz</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.04] border border-white/10 font-label text-label-md text-on-surface">
              <span
                className="material-symbols-outlined text-[18px] text-accent-cyan"
                aria-hidden="true"
              >
                phone_iphone
              </span>
              Available on iOS
            </span>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.04] border border-white/10 font-label text-label-md text-on-surface">
              <span
                className="material-symbols-outlined text-[18px] text-accent-cyan"
                aria-hidden="true"
              >
                android
              </span>
              Available on Android
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
