# Gym Tracker — Product Requirements Document

**Version:** 1.0  
**Product type:** Cross-platform mobile application  
**Platforms:** iOS and Android  
**Framework:** React Native with Expo  
**Product category:** Fitness / Strength Training / Workout Tracking

---

## 1. Product Overview

### 1.1 Product Vision

Build a premium, minimal, and powerful gym workout tracking application that helps users record workouts, monitor strength progression, automatically calculate personal records (PRs), and understand their fitness performance over time.

The application should make workout logging extremely fast while providing detailed historical data and meaningful performance analytics.

It should function as a personal digital strength journal.

### 1.2 Problem Statement

Many gym-goers struggle to consistently track their workouts and understand whether they are actually progressing.

Common problems include:

- Forgetting weights and repetitions from previous sessions.
- Not knowing how many sets were completed.
- Difficulty comparing current workouts with previous workouts.
- Manually calculating personal records.
- Losing workout history.
- Not having a clear picture of strength progression.
- Using complicated applications with unnecessary features.

### 1.3 Proposed Solution

Create an application that provides:

1. Fast daily workout logging.
2. Exercise and custom exercise management.
3. Individual set tracking with weight and repetitions.
4. Automatic personal record detection.
5. Date-wise workout history.
6. Exercise-specific performance analytics.
7. Fitness goals and progress tracking.
8. Offline workout logging with cloud synchronization.

### 1.4 Product Philosophy

- Minimal interface, powerful functionality.
- Logging should take as few interactions as possible.
- Every completed set should be preserved.
- Historical workout data should never be accidentally overwritten.
- Analytics should be based on actual recorded performance.
- Core workout tracking should work without an internet connection.

---

## 2. Target Audience

### Primary Audience

Individuals who regularly perform strength training at gyms and want to monitor their progress.

### Secondary Audience

- Beginners starting their fitness journey.
- Intermediate gym-goers following structured workout routines.
- Advanced lifters tracking progressive overload.
- Individuals following Push/Pull/Legs, Upper/Lower, or custom training splits.

### User Persona

A gym-goer who visits the gym regularly, performs multiple exercises per session, and wants to record every set's weight and repetitions.

The user wants to quickly check previous performance, aim for progressive overload, and automatically know when a new PR is achieved.

---

## 3. Goals and Success Metrics

### Product Goals

- Make recording a workout effortless.
- Maintain an accurate workout history.
- Automatically detect personal records.
- Help users identify strength improvements.
- Encourage consistent training through meaningful goals and progress visualization.

### Success Metrics

| Metric | Measurement |
|---|---|
| Workout completion | Completed sessions per user |
| Logging efficiency | Time required to log a set |
| User retention | Weekly and monthly active users |
| Engagement | Workouts logged per week |
| Progress tracking | Users viewing analytics and PRs |
| Reliability | Successful local saves and sync operations |

---

## 4. Core Features and Functional Requirements

### 4.1 User Authentication and Profile

Users should be able to:

- Register using email and password.
- Sign in and sign out.
- Reset their password.
- Maintain a personal fitness profile.
- Select preferred weight units (kg or lbs).
- Set their height and body weight.
- Select their preferred timezone.

Profile information should be synchronized across devices.

### 4.2 Home Dashboard

The home screen should provide an overview of the user's current training activity.

Required components:

- Greeting and user profile.
- Current date and day.
- Start Workout button.
- Today's workout summary.
- Weekly workout activity.
- Recent personal records.
- Workout streak.
- Weekly training statistics.
- Quick access to workout history.

The dashboard should prioritize the Start Workout action.

### 4.3 Workout Session Management

Users should be able to:

- Start a new workout.
- Give a workout a custom name.
- Add multiple exercises.
- Reorder exercises.
- Remove exercises.
- Pause or resume a workout.
- Finish a workout.
- Edit previous workout sessions.
- Add notes to a session.

Each workout session must have a unique identifier and an associated workout date.

Multiple sessions on the same calendar day should be supported.

Workout statuses:

- In Progress
- Completed
- Abandoned

An unfinished workout should be recoverable after closing or reopening the application.

### 4.4 Exercise Library

Provide a searchable exercise library.

Each exercise should contain:

- Exercise name.
- Exercise category.
- Primary muscle group.
- Secondary muscle groups.
- Equipment type.
- Exercise instructions.
- Optional demonstration image or video.

Example categories:

**Chest**
- Bench Press
- Incline Bench Press
- Dumbbell Fly
- Cable Crossover

**Back**
- Lat Pulldown
- Seated Cable Row
- Barbell Row
- Deadlift

**Shoulders**
- Shoulder Press
- Lateral Raises
- Front Raises
- Reverse Pec Deck

**Arms**
- Dumbbell Bicep Curl
- Hammer Curl
- Tricep Pushdown
- Skull Crushers

**Legs**
- Squats
- Leg Press
- Leg Extensions
- Leg Curls
- Calf Raises

Users must also be able to create custom exercises.

Custom exercises should support the same tracking and analytics features as standard exercises.

### 4.5 Exercise Set Tracking

This is the most important feature of the application.

Each exercise added to a workout should support multiple individual sets.

Every set should have:

- Set number.
- Weight.
- Target repetitions (optional).
- Actual repetitions.
- Set type.
- Completion status.
- Optional notes.

Example:

**Dumbbell Bicep Curl**

| Set | Weight | Target Reps | Actual Reps |
|---|---:|---:|---:|
| 1 | 8 kg | 12 | 12 |
| 2 | 10 kg | 10 | 10 |
| 3 | 12 kg | 8 | 7 |

Users should be able to:

- Add unlimited practical sets.
- Edit weight and repetitions.
- Delete individual sets.
- Mark sets as completed.
- Add warm-up sets.
- Add drop sets.
- Add failure sets.
- Reorder sets.
- Copy the previous workout's set configuration.

The application must preserve the exact weight and repetitions of every completed set.

Target repetitions and actual repetitions must remain separate fields.

### 4.6 Quick Workout Logging

Workout logging must be optimized for use inside a gym.

Requirements:

- Display the previous workout's weights and repetitions.
- Allow users to quickly enter current performance.
- Provide an Add Set action.
- Provide a one-tap set completion action.
- Automatically increment set numbers.
- Preserve entered data immediately.
- Allow users to move between exercises without losing progress.

A user should not have to navigate through multiple screens to record a single set.

### 4.7 Automatic Personal Record (PR) Tracking

The application must automatically compare completed sets against historical records for the same exercise.

Supported PR categories:

**1. Maximum Weight PR**
The highest weight lifted for a completed set.

**2. Maximum Repetition PR**
The highest repetitions achieved in a set.

**3. Best Set Volume PR**
The highest weight multiplied by repetitions in a set.

**4. Estimated One-Rep Maximum (1RM)**
An estimate of the maximum weight a user could lift for one repetition.

Epley formula:

Estimated 1RM = Weight × (1 + Reps / 30)

Example:

60 kg × 5 reps = 70 kg estimated 1RM.

PR requirements:

- Compare every completed set with historical records.
- Display a PR achievement immediately after a qualifying set.
- Save the record category, value, exercise, date, and originating set.
- Display the previous record for comparison.
- Support multiple PR categories for one exercise.
- Recalculate records when historical sets are edited or deleted.
- Avoid counting incomplete sets.

Estimated 1RM should be treated as an estimate, not an actual tested maximum. It should be displayed only for suitable repetition ranges.

### 4.8 Workout Calendar and History

Provide a calendar-based workout history.

Requirements:

- Automatically select the current local date.
- Display completed workout dates.
- Allow users to select any previous date.
- Display all sessions for a selected date.
- Open historical workout details.
- Edit historical sessions.
- Delete sessions with confirmation.
- Display workout frequency.

Date management rules:

- Store the workout's calendar date separately from its timestamp.
- Use the user's selected timezone for assigning the workout date.
- Do not change historical dates when the calendar day changes.
- Automatically use the new local date when creating a new daily session.
- Preserve workout data across timezone changes.

### 4.9 Exercise Analytics

Each exercise should have an individual analytics page.

Display:

- Highest weight lifted.
- Maximum repetitions.
- Best set volume.
- Estimated 1RM.
- Total completed sets.
- Total workout sessions.
- Total training volume.
- Recent performance.
- Strength progression graph.

Users should be able to filter analytics by:

- 7 days.
- 30 days.
- 3 months.
- 6 months.
- 1 year.
- All time.

### 4.10 Fitness Goals

Users should be able to create goals such as:

- Reach 60 kg bench press.
- Complete 12 workout sessions per month.
- Achieve 10 pull-ups.
- Reach a target body weight.
- Increase squat strength.
- Train a particular muscle group a certain number of times per week.

Goal attributes:

- Goal name.
- Goal category.
- Target value.
- Current value.
- Starting value.
- Target date.
- Progress percentage.
- Completion status.

Display visual progress indicators and notify users when a goal is achieved.

### 4.11 Workout Templates

Allow users to save reusable workout routines.

Examples:

- Push Day
- Pull Day
- Leg Day
- Upper Body
- Lower Body
- Full Body

Users should be able to create custom templates and start a workout directly from a saved template.

Templates should preserve exercise order and optional target sets and repetitions.

### 4.12 Rest Timer

Provide a configurable rest timer.

Requirements:

- Start timer after completing a set.
- Allow manual timer start.
- Preset durations: 30, 60, 90, 120 and 180 seconds.
- Allow custom durations.
- Provide vibration or notification when the timer finishes, subject to device permissions.
- Allow skipping or restarting the timer.

### 4.13 Body Weight Tracking

Allow users to record body weight over time.

Requirements:

- Add daily or occasional measurements.
- Support kg and lbs.
- Display historical records.
- Show body weight progression graphs.
- Compare body weight changes over selectable time periods.

Body weight tracking is a supporting feature, not a replacement for dedicated health or medical applications.

### 4.14 Workout Notes

Users should be able to add:

- General session notes.
- Exercise-specific notes.
- Set-specific notes.

Examples:

- Improved form.
- Felt unusually tired.
- Increased weight.
- Used assisted repetitions.

### 4.15 Offline Support and Synchronization

Workout logging must work offline.

Requirements:

- Store new workout data locally.
- Allow editing workouts without internet access.
- Queue unsynchronized changes.
- Synchronize when connectivity returns.
- Prevent duplicate workout sessions.
- Handle conflicting edits.
- Display synchronization status.

Local workout data must not be lost when the app closes unexpectedly.

---

## 5. Application Navigation

The application should use four primary navigation tabs.

1. Home
2. Exercises
3. History
4. Progress

Profile and settings should be accessible from the Home dashboard.

### Screen Structure

**Home**
- Dashboard
- Start Workout
- Active Workout
- Workout Summary

**Exercises**
- Exercise Library
- Search and Filters
- Exercise Details
- Exercise History
- Exercise Analytics
- Create Custom Exercise

**History**
- Workout Calendar
- Daily Sessions
- Historical Workout Details
- Edit Previous Workout

**Progress**
- Personal Records
- Strength Analytics
- Fitness Goals
- Body Weight History
- Weekly and Monthly Statistics

**Additional Screens**
- Authentication
- User Profile
- Workout Templates
- Rest Timer
- Settings

---

## 6. Design and User Experience Requirements

### 6.1 Design Direction

The application should follow a premium, minimal, Apple Fitness-inspired design language.

Design principles:

- Clean typography.
- Strong visual hierarchy.
- Generous spacing.
- Minimal unnecessary decoration.
- Smooth transitions.
- Subtle animations.
- Clear data visualization.
- Consistent spacing and component sizing.
- Responsive layouts for different phone sizes.

### 6.2 Visual Direction

Suggested starting palette:

| Element | Color |
|---|---|
| Primary background | #FFFFFF |
| Primary text | #111111 |
| Secondary text | #777777 |
| Accent | #2F6BFF |
| Success / PR | #20B978 |
| Dividers | #EAEAEA |
| Secondary surface | #F5F5F7 |

Dark mode should also be supported.

The design should feel like a polished native mobile product, not a generic web dashboard placed inside a mobile application.

### 6.3 Interaction Requirements

- One-tap set completion.
- Fast numeric input for weights and reps.
- Haptic feedback for important interactions.
- Smooth screen transitions.
- Lightweight chart animations.
- Clear confirmation for destructive actions.
- Accessible text and touch targets.
- Support for device safe areas.

---

## 7. Technical Architecture

### 7.1 Frontend

**React Native + Expo**

Recommended implementation:

- React Native
- Expo SDK
- TypeScript
- Expo Router
- TanStack Query for server state and synchronization.
- Zustand for lightweight client-side state.
- React Hook Form for form handling.
- Zod for input validation.
- React Native Reanimated for animations.
- React Native Gesture Handler.
- A charting library compatible with the chosen Expo setup.

### 7.2 Backend

**Supabase**

Services:

- Supabase Authentication.
- PostgreSQL database.
- Supabase Row Level Security.
- Supabase Storage for exercise media.
- Supabase Edge Functions when server-side processing is required.

### 7.3 Local Storage

Recommended:

- Expo SQLite for persistent local workout storage.
- A local-first repository layer for workout operations.
- A synchronization queue for offline changes.
- SecureStore for appropriate sensitive local credentials.

Do not depend on network requests to save every set.

### 7.4 Notifications

Use Expo Notifications for:

- Workout reminders.
- Goal achievements.
- Rest timer notifications.
- Optional activity reminders.

Notifications must be configurable and permission-based.

### 7.5 Suggested Architecture

Use a feature-based project structure:

src/
- app/
- components/
- features/
  - auth/
  - dashboard/
  - workouts/
  - exercises/
  - personal-records/
  - analytics/
  - goals/
  - history/
  - body-weight/
  - templates/
- database/
- hooks/
- services/
- store/
- utils/
- theme/
- types/

Keep business logic separate from UI components.

PR calculation, date management, workout volume calculations and synchronization should be implemented in reusable domain services.

---

## 8. Database Design

Recommended relational entities:

### users
- id
- email
- display_name
- preferred_unit
- timezone
- created_at

### exercises
- id
- name
- primary_muscle_group
- secondary_muscle_groups
- equipment
- category
- instructions
- is_custom
- created_at

### workout_sessions
- id
- user_id
- workout_name
- workout_date
- started_at
- completed_at
- status
- notes
- created_at
- updated_at

### workout_exercises
- id
- workout_session_id
- exercise_id
- exercise_order
- notes

### workout_sets
- id
- workout_exercise_id
- set_number
- weight
- target_reps
- actual_reps
- set_type
- is_completed
- notes
- created_at
- updated_at

### personal_records
- id
- user_id
- exercise_id
- record_type
- weight
- reps
- achieved_at
- workout_set_id

### workout_templates
- id
- user_id
- name
- description
- created_at

### template_exercises
- id
- template_id
- exercise_id
- exercise_order
- target_sets
- target_reps

### fitness_goals
- id
- user_id
- title
- goal_type
- starting_value
- target_value
- current_value
- target_date
- status

### body_weight_entries
- id
- user_id
- weight
- recorded_at

All user-owned records must be protected using Supabase Row Level Security.

Use foreign keys, indexes, and appropriate constraints to preserve data integrity.

---

## 9. Important Business Logic

### Workout Volume

Set volume = Weight × Actual Repetitions.

Session volume = Sum of completed set volumes across all exercises.

Do not count warm-up, incomplete or abandoned sets as completed training volume by default.

### PR Detection

For each completed set:

1. Identify the exercise.
2. Retrieve applicable historical records.
3. Compare weight, reps, volume and estimated 1RM.
4. Identify any new records.
5. Save the originating set reference.
6. Display the achievement.
7. Recompute affected records if historical data changes.

### Date Management

- Use ISO calendar dates for workout_date.
- Store timestamps in UTC.
- Resolve calendar-day display using the user's configured timezone.
- Never generate a new historical workout date from the current date during synchronization.

### Weight Units

Store weights in a consistent canonical unit internally and convert for display.

Support kilograms and pounds.

### Data Integrity

- Every workout session has a unique ID.
- Every workout set has a unique ID.
- Set numbers are scoped to their exercise instance.
- Completed set values are persisted immediately.
- Deleted workouts must not leave orphaned PR references.
- Sync operations must be idempotent.

---

## 10. Security and Privacy

- Use authenticated user accounts.
- Enforce Row Level Security.
- Ensure users can access only their own workout records.
- Secure authentication tokens.
- Never store passwords directly.
- Validate inputs on the client and server.
- Use HTTPS for network communication.
- Provide account deletion and personal data export.
- Do not collect unnecessary personal information.

---

## 11. Non-Functional Requirements

### Performance
- Home screen should load quickly.
- Set logging should feel instantaneous.
- Large workout histories should be paginated.
- Charts should avoid loading unnecessary historical records.

### Reliability
- No loss of saved workout sets.
- Recover unfinished workouts.
- Handle application crashes.
- Handle interrupted synchronization.

### Compatibility
- Support current supported iOS and Android versions.
- Adapt to common phone screen sizes.
- Respect operating system accessibility settings.

### Maintainability
- Use TypeScript throughout.
- Follow reusable component architecture.
- Separate UI, domain logic and data access.
- Implement unit tests for critical calculations.
- Document database migrations and business rules.

---

## 12. MVP Acceptance Criteria

The first release is considered functionally complete when:

1. A user can register and sign in.
2. A user can start a workout for the current date.
3. A user can add exercises.
4. A user can add multiple sets to an exercise.
5. Each set can store weight and actual repetitions independently.
6. A user can edit and delete sets.
7. Workout history is retained date-wise.
8. The application automatically calculates applicable PRs.
9. PR achievements show the relevant date and set.
10. Users can view previous exercise performance.
11. Users can see strength progression charts.
12. Users can create fitness goals.
13. Users can create and reuse workout templates.
14. Workout data remains accessible offline.
15. Offline changes synchronize without duplication.
16. Users can edit historical sessions.
17. Both light and dark modes work correctly.

---

## 13. Development Roadmap

### Phase 1 — Foundation
- Initialize Expo project.
- Configure TypeScript.
- Set up navigation.
- Build design system.
- Configure Supabase.
- Implement authentication.
- Set up local database.

### Phase 2 — Workout Tracking
- Exercise library.
- Custom exercises.
- Workout sessions.
- Set logging.
- Session completion.
- Workout history.

### Phase 3 — Intelligence and Records
- Automatic PR calculation.
- Exercise-specific records.
- Estimated 1RM.
- Workout volume calculations.
- Previous session comparison.

### Phase 4 — Analytics and Goals
- Exercise progression charts.
- Workout statistics.
- Fitness goals.
- Body weight tracking.
- Weekly and monthly reports.

### Phase 5 — Advanced Experience
- Workout templates.
- Rest timers.
- Offline synchronization.
- Notifications.
- Performance optimization.
- Accessibility testing.

### Phase 6 — Release
- iOS testing.
- Android testing.
- App icon and launch screen.
- Privacy policy.
- Store listing assets.
- Production deployment.

---

## 14. Out of Scope for Initial Release

The following are intentionally excluded:

- Meal planning.
- Calorie tracking.
- Nutrition database.
- AI workout generation.
- Social networking.
- Trainer subscriptions.
- Gym membership management.
- Wearable integrations.

These can be considered in future versions without compromising the core strength-tracking experience.

---

## 15. Final Product Definition

Gym Tracker is a cross-platform mobile application built with React Native and Expo that enables users to record daily strength workouts, manage exercises and sets, monitor historical performance, automatically calculate personal records, and track fitness goals through a minimal and premium interface.

Its primary differentiator is the combination of frictionless workout logging, reliable historical data, automatic PR tracking, and meaningful strength analytics.

**Core principle: Every rep counts. Every set is remembered. Every improvement is measurable.**