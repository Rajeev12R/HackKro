# HackKro - Platform Source Code

India's Premier Hackathon & Opportunity Platform built with **Next.js 14 (App Router)**, **React 18**, **Tailwind CSS**, **Shadcn UI**, and **MongoDB (Mongoose)**.

---

## 📁 Project Architecture

```
├── app/                          # Next.js App Router (Pages, Layouts & APIs)
│   ├── (public pages)            # Home, About, Events, Blog, Contact, Gallery, Feedback, Team
│   ├── organizer/                # Organizer Portal (Login, Dashboard, Opportunities, Rounds, Roster, Submissions)
│   ├── ambassador/               # Campus Ambassador Portal (Login, Overview, Referrals, Tasks, Leaderboard, Profile)
│   ├── test/                     # Online candidate assessment portal
│   └── api/                      # Backend REST API Endpoints
│       ├── organizer/            # Organizer auth, stats, opportunities CRUD, rounds, registrations & review APIs
│       ├── ambassador/           # Ambassador auth, profile, overview, referrals, tasks, points & leaderboard APIs
│       ├── contact/              # Public contact form submission & notifications
│       ├── events/               # Events listing & real-time registration counts
│       ├── events/register/      # Event registration with ticket ID generation, referral attribution & email
│       ├── subscribe/            # Newsletter subscription handler
│       ├── unsubscribe/          # Newsletter unsubscribe handler
│       ├── linkedin/posts/       # Public community updates feed
│       └── test/                 # Assessment APIs (login, details, timer start, auto-evaluator)
├── components/                   # Reusable UI Components & Primitives (Shadcn UI)
├── hooks/                        # Custom React hooks (use-toast, use-mobile)
├── lib/                          # Backend & Frontend Utilities
│   ├── mongoose.ts               # Cached Mongoose connection (uses env variable)
│   ├── organizer-auth.ts         # Organizer PBKDF2 hashing & JWT cookie auth
│   ├── ambassador-auth.ts        # Ambassador PBKDF2 hashing, JWT auth, level & email-masking helpers
│   ├── test-evaluator.ts         # Automated test evaluation & scoring engine
│   ├── test-library.ts           # Assessment questions repository & defaults
│   ├── events-data.ts            # Fallback static event dataset
│   └── utils.ts                  # Styling helpers (clsx + tailwind-merge)
├── models/                       # Mongoose Database Schemas
│   ├── organizer.ts              # Organizer accounts & verification status
│   ├── opportunity.ts            # Dynamic hackathons/events & multi-round configurations
│   ├── submission.ts             # Participant round submissions, scores & audit history
│   ├── ambassador.ts             # Campus Ambassador profiles, referral codes & approval status
│   ├── referral.ts               # Attributed participant referrals (duplicate- & self-referral protected)
│   ├── ambassador-task.ts        # Assigned ambassador tasks & proof submissions
│   ├── points-ledger.ts          # Transparent backend points ledger
│   ├── event-registration.ts     # Participant registrations (with optional referralCode)
│   ├── subscriber.ts             # Newsletter subscribers
│   ├── feedback.ts               # Feedback submissions
│   ├── test.ts                   # Assessment test configurations
│   ├── test-candidate.ts         # Candidate profiles & scores
│   └── task.ts                   # Task definitions
├── scripts/                      # Local Seeding & Automated QA Scripts
│   ├── seed-organizer.js         # Seeds verified/pending organizers, opportunities & submissions
│   ├── test-organizer-qa.js      # End-to-end Organizer API & role-isolation QA suite
│   ├── seed-ambassador.js        # Seeds approved/pending ambassadors, tasks, referrals & points
│   └── test-ambassador-qa.js     # End-to-end Ambassador API, validation & security QA suite
└── public/                       # Static media, icons, and placeholder assets
```

---

## 🔒 Privacy & Security Notice
- **No Production Secrets**: Hardcoded database credentials, private company email passwords, and JWT keys have been removed.
- **Private Data Protection**: Internal admin data-exporting APIs have been separated, participant emails are masked on ambassador referral views, and leaderboard endpoints never expose sensitive contact details.
- **Server-Side Authorization**: All Organizer and Campus Ambassador endpoints enforce role, ownership, and approval checks on the server.
- **Local Testing**: Set your own local or test credentials using `.env.local` as described below.

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
# or
pnpm install
```

### 2. Configure Environment Variables
Copy the template `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Update `.env.local` with your MongoDB connection string (e.g., local MongoDB `mongodb://127.0.0.1:27017/hackkro_dev`) and other settings.

### 3. Seed Local Test Data (Optional)
Populate sample accounts, events, tasks, referrals, and submissions:
```bash
node scripts/seed-organizer.js
node scripts/seed-ambassador.js
```

### 4. Run the Development Server
```bash
npm run dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

- **Organizer Portal**: [http://localhost:3000/organizer/login](http://localhost:3000/organizer/login)
  - Verified demo account: `organizer@hackkro.com` / `organizer123`
  - Pending demo account: `pending@campus.edu` / `campus123`
- **Campus Ambassador Portal**: [http://localhost:3000/ambassador/login](http://localhost:3000/ambassador/login)
  - Approved demo account: `ambassador@hackkro.com` / `ambassador123`
  - Pending demo account: `pending.ca@campus.edu` / `campus123`

### 5. Run Type-Check & QA Suites
```bash
npx tsc --noEmit
node scripts/test-organizer-qa.js
node scripts/test-ambassador-qa.js
```

---

## 🛠️ Tech Stack
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS, PostCSS
- **UI Components**: Shadcn UI, Radix UI, Lucide Icons
- **Database**: MongoDB with Mongoose ODM
- **Email**: Nodemailer (SMTP)
