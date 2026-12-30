# Divine Peace

Divine Peace is a web platform for organizing live, coach-led student meditation sessions over Google Meet, tracking daily attendance streaks, and maintaining real-time cohort leaderboards.

The application is built with HTML5, CSS3, and modular ES6 JavaScript backed by Firebase Authentication and Cloud Firestore, with no frontend build pipeline or runtime npm dependencies.

---

## Core Capabilities

### Student Portal
- **Google Sign-In & Onboarding**: Students authenticate via Google Sign-In and complete a one-time profile (Full Name, USN, Mobile Number) to receive configurable Welcome XP and the initial milestone badge.
- **5-Minute Join Unlock Window**: Scheduled Google Meet links remain locked with a live per-second countdown and automatically activate 5 minutes before the session start time.
- **Google Calendar Sync**: Registering for a session opens a pre-filled Google Calendar event (supporting single sessions, daily series, custom weekdays, and specific dates) and provides an `.ics` download with a 5-minute reminder alarm.
- **Pre-Session Alerts**: In-app notification center, Web Notification API alerts, and a Web Audio reminder chime trigger 5 minutes prior to registered sessions.
- **Streaks, Milestones & Leaderboard**: Daily attendance increments student streaks and XP. Ongoing events display daily standings; once the final session of an event ends, the leaderboard declares the Top 3 and unlocks downloadable 1200x630 PNG achievement cards for LinkedIn, X, WhatsApp, or native sharing.

### Coach Studio
- **Flexible Event Management**: Coaches can create, edit, cancel, reactivate, and delete meditation events using four real-life scheduling modes:
  - One-Time Event
  - Daily Recurring Series
  - Custom Days of the Week (e.g., Mon / Wed / Fri)
  - Specific Calendar Dates
- **Attendance Verification**: Automatic check-in when students click the active Google Meet join button, paired with per-session manual attendance verification by the coach.

### Admin Console
- **Database-Gated Access**: Admin and Coach logins are verified against Firestore's `authorized_roles` collection via a unified staff login portal (`staff-login.html`) supporting both Google Sign-In and Email/Password.
- **Platform Governance**: Manage authorized Admin and Coach emails, moderate user accounts (search, XP adjustments, suspend/activate, delete), configure gamification parameters (Welcome XP, daily XP, streak bonus, join unlock window), and reset seasonal leaderboards.
- **Multi-Coach Event Oversight**: Filter, inspect, and edit details of events published by any coach (event creation is restricted to coaches).

### Interface
- Responsive across desktop, tablet, and mobile devices with Light and Dark themes persisted in `localStorage`.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | HTML5, CSS3 (Custom Properties), Vanilla JavaScript (ES Modules) |
| Authentication | Firebase Authentication v11 (Google Sign-In, Email/Password) |
| Database | Cloud Firestore v11 (Real-time snapshots & Security Rules) |
| Local Server | Node.js built-in `http` static server with ETag caching (`server.mjs`) |
| Testing | Node.js built-in test runner (`node:test`, `node:assert`) |

---

## Project Structure

```text
.
├── index.html                    # Public homepage & live upcoming schedule
├── login.html                    # Student Google Sign-In
├── register.html                 # Student onboarding (USN, Mobile, Welcome XP)
├── dashboard.html                # Student dashboard (sessions, streaks, reminders)
├── leaderboard.html              # Daily standings, post-event Top 3 & share cards
├── staff-login.html              # Unified Coach / Admin login portal
├── coach.html                    # Coach event management & attendance studio
├── admin.html                    # Admin console (roles, users, settings, events)
├── css/
│   └── styles.css                # Design tokens, Light/Dark themes, responsive layout
├── js/
│   ├── firebase-config.js        # Firebase project configuration (local)
│   ├── firebase-config.example.js
│   ├── auth.js                   # Auth state, role gating, navbar & session cache
│   ├── theme.js                  # Light/Dark mode persistence
│   ├── apple-tabs.js             # Segmented tab control controller
│   ├── schedule-utils.js         # Occurrence generator, 5-min unlock & completion logic
│   ├── calendar-utils.js         # Google Calendar URL & RFC 5545 .ics builder
│   ├── streak-service.js         # Firestore registration, attendance & XP transactions
│   ├── notifications.js          # 5-minute pre-class monitor & Web Audio chime
│   ├── achievement-card.js       # HTML5 Canvas 1200x630 PNG rank card generator
│   ├── icons.js                  # Inline monochrome SVG icon definitions
│   └── pages/                    # Page-specific controllers
├── assets/
│   └── hero-sanctuary.jpg        # Homepage hero photograph
├── tests/
│   └── engines.test.mjs          # Unit tests for scheduling & calendar engines
├── firestore.rules               # Cloud Firestore security rules
├── server.mjs                    # Zero-dependency static server
├── Launch-Bodhyanam.bat          # Windows one-click launcher
└── FIREBASE_SETUP.md             # Firebase console configuration checklist
```

---

## Firestore Collections

- `users/{uid}`: Student and staff profiles (`name`, `usn`, `mobile`, `email`, `role`, `xp`, `currentStreak`, `longestStreak`, `totalSessionsAttended`, `badges`, `status`).
- `authorized_roles/{email}`: Lowercase email allowlist mapping authorized staff to `admin` or `coach`.
- `meditation_classes/{classId}`: Event metadata, Google Meet link, optional password, schedule mode (`once`, `daily`, `custom_weekdays`, `specific_dates`), and status.
- `registrations/{classId}_{uid}`: Student enrollment, calendar sync flag, and attended session day indices.
- `attendance/{classId}_day{dayIndex}_{uid}`: Idempotent per-session attendance logs (`auto_join` or `coach`).
- `settings/platform`: Configurable XP rewards and early-join unlock window (minutes).

---

## Setup & Running Locally

### Prerequisites
- Node.js v20+
- A Firebase project with **Authentication** (Google & Email/Password enabled) and **Cloud Firestore** enabled.

### 1. Configure Firebase
Copy `js/firebase-config.example.js` to `js/firebase-config.js` and enter your Firebase Web App credentials.

### 2. Deploy Firestore Rules & Initial Admin
1. Publish the contents of `firestore.rules` in **Firebase Console -> Firestore Database -> Rules**.
2. In **Firestore Database -> Data**, create the `authorized_roles` collection and add your initial administrator document:
   - **Document ID**: `<admin-email-lowercase>`
   - **Fields**: `email` (string), `role` (`"admin"`), `addedBy` (`"system"`).

Additional details are documented in `FIREBASE_SETUP.md`.

### 3. Start the Application
On Windows, double-click `Launch-Bodhyanam.bat`, or run from a terminal:

```bash
node server.mjs
```

Open `http://localhost:3000` in your browser.

---

## Running Tests

```bash
npm test
```

This runs `node --test tests/engines.test.mjs`, verifying Google Meet link normalization, the 5-minute join unlock state machine, recurring and specific-date occurrence generation, Google Calendar / `.ics` output, and post-meeting completion detection.
