# Privacy Policy — GymBro

**Effective Date:** December 18, 2026

GymBro is designed as a privacy-first strength training journal. We collect only the minimum data needed to store, synchronize, and analyze your workouts across your devices.

## Data We Collect
- **Account Information:** Email address and display name used for authentication and profile sync.
- **Training Data:** Workout sessions, exercises, sets, weights, repetitions, personal records, workout templates, fitness goals, and optional body weight measurements.
- **Preferences:** Preferred weight unit (`kg`/`lbs`), height, timezone, and notification settings.

## How Your Data Is Stored & Protected
- Workouts are stored locally on your device using SQLite so you can train offline.
- When connected and signed in, records synchronize over HTTPS to Supabase PostgreSQL protected by Row Level Security (RLS), ensuring only your authenticated account can access your records.
- Authentication tokens are stored securely on-device via Expo SecureStore. Passwords are never stored in plaintext.

## Your Rights: Export & Deletion
- **Data Export:** You can export all of your workout, personal record, goal, and body weight data in JSON format at any time from **Settings → Export Personal Data**.
- **Account Deletion:** You can permanently delete your account and all associated local and cloud records from **Settings → Delete Account**.
