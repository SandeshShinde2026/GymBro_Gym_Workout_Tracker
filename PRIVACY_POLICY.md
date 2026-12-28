# Privacy Policy — GymBroz

**Effective Date:** December 23, 2026

GymBroz is designed as a privacy-first strength training journal and step tracker. We collect only the minimum data needed to store, synchronize, and analyze your workouts and daily movement across your devices.

## 1. Data We Collect
- **Account Information:** Email address, display name, and optional `@username` used for authentication, profile sync, and GymBroz friend discovery.
- **Training Data:** Workout sessions, exercises, sets, weights, repetitions, personal records, workout templates, weekly plans, fitness goals, and optional body weight measurements.
- **Health & Activity Data (Steps):**
  - **iOS (Apple HealthKit & CoreMotion):** With your explicit permission, GymBroz reads your daily and recent step count (`HKQuantityTypeIdentifierStepCount`) from Apple HealthKit and uses CoreMotion (`CMPedometer`) for live foreground step updates.
  - **Android (Health Connect & Physical Activity Sensor):** With your explicit permission, GymBroz reads and writes daily step counts (`StepsRecord`) via Android Health Connect and reads your device's built-in hardware step counter (`ACTIVITY_RECOGNITION`).
- **Preferences:** Preferred weight unit (`kg`/`lbs`), height, timezone, daily step goal, and notification settings.

## 2. How Health & Step Data Is Used
- HealthKit, CoreMotion, Health Connect, and step-sensor data are used **strictly** to display your daily step progress, streaks, and workout/step comparisons with accepted GymBros.
- **No Advertising or Data Brokers:** GymBroz **never** uses Apple HealthKit or Android Health Connect data for advertising, marketing, profiling, or sale/transfer to third-party data brokers.

## 3. Social Sharing (GymBros)
- You control whether your stats are shared via the **Share Stats with GymBros** toggle in Profile Settings.
- Only users you explicitly accept as **GymBros** can view your shared training metrics and daily step totals. You may remove, block, or report any user at any time.

## 4. Storage, Security & Retention
- Data is stored locally in SQLite on your device for offline use and synchronized over HTTPS to Supabase PostgreSQL protected by Row Level Security (RLS).
- Authentication tokens are stored securely on-device via Expo SecureStore (iOS Keychain / Android Keystore).
- Data is retained until you delete individual records or delete your account.

## 5. Your Rights: Export & Account Deletion
- **Data Export:** Export all of your local workout, PR, goal, weekly plan, and body weight data as JSON anytime from **Settings → Export Personal Data**.
- **In-App Account Deletion:** Permanently delete your account and all associated local and cloud records from **Settings → Delete Account**.
- **External Deletion Request:** If you no longer have the app installed, email **support@gymbro.app** (or your published support email) with your registered account email to request complete account deletion within 7 days.
