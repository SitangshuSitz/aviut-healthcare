# Aviut Healthcare

A healthcare professional hiring platform (Zoho-style) built with Next.js, Prisma (SQLite), NextAuth, and Razorpay subscription billing.

## Features

- Separate **Employer** and **Job Seeker** login/signup
- Employers: post jobs, manage applicants, subscription plans from **₹399/month** (16 posts) to **₹12,999/year** (unlimited)
- Job seekers: free browsing/applying, **Gold Membership** (₹2,199/year) unlocks employer contact emails and priority visibility
- Razorpay Checkout for subscription payments, with signature verification + webhook support

## Setup

1. Install dependencies:
   ```
   npm install
   ```
2. Copy `.env.example` to `.env` (already done) and fill in your Razorpay **test mode** keys from https://dashboard.razorpay.com/app/keys.
   Until real keys are set, everything except checkout works (you can still explore the app, post jobs, etc. by seeding an already-subscribed demo employer — see below).
3. Create the database and run migrations:
   ```
   npm run db:migrate
   ```
4. Seed demo data (creates a subscribed demo employer, a demo job seeker, and sample job postings):
   ```
   npm run db:seed
   ```
5. Start the dev server:
   ```
   npm run dev
   ```
   Visit http://localhost:3000

## Demo logins (after seeding)

Demo accounts use the password in the private `DEMO_PASSWORD` setting (see `.env.example`). Choose the matching tab (Student / Professional or Company) on the login page.

Seed with `DEMO_PASSWORD=<your password> npm run db:seed`. Running the seed again with a new `DEMO_PASSWORD` changes the demo password. Always set it on the live site.

| Login | Tab | What you'll see |
|---|---|---|
| `employer@demo.com` | Company | Active plan; applicants at every stage (new, interview, offer, hired) |
| `company2@demo.com` | Company | No plan yet (subscribe prompts) |
| `jobseeker@demo.com` | Student / Professional | Confirmed interview, licences (one expiring soon) |
| `student@demo.com` | Student / Professional | Interview invitation: pick a time |
| `physio@demo.com` | Student / Professional | Gold member with a job offer to accept or decline |
| `nurse@demo.com` | Student / Professional | New applicant with an expired registration |

These are created only by `npm run db:seed`. Don't run the seed against your production database.

## Notes

- Plans and prices (INR) live in one place, `lib/plans.ts`: the Pricing page, Billing pages and Razorpay checkout all use it. Starter / Growth / Pro post limits are enforced per 30 days (`lib/billing.ts`).
- Subscriptions are simple 30-day terms activated on successful payment (`app/api/razorpay/verify`), with a webhook fallback at `app/api/razorpay/webhook` for production reliability.
- Logo: `public/brand/` holds the official Aviut logo (full, white-lettering for dark backgrounds, and icon only); `app/icon.png` is the browser-tab icon. `components/Logo.tsx` renders them.
- Switch `DATABASE_URL` in `.env` to a Postgres connection string and update `provider` in `prisma/schema.prisma` if you outgrow SQLite.
