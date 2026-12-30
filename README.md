# WeeklyRhythm — Small Business Leadership Dashboard (V1)

Industry-agnostic, multi-tenant SaaS web application built with **Next.js 15 (App Router)**, **Tailwind CSS**, **Drizzle ORM**, and **Neon Postgres**.

## 5-Minute Setup & Deploy

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment variables**
   Copy `.env.example` to `.env.local` and paste your Neon `DATABASE_URL` and a random `AUTH_SECRET`.
3. **Push schema & seed demo workspace**
   ```bash
   npm run db:push
   npm run db:seed
   ```
4. **Run automated tests**
   ```bash
   npm test
   ```
5. **Run locally or deploy to Vercel**
   ```bash
   npm run dev
   ```
   Connect this repo in Vercel, add the same environment variables (`DATABASE_URL`, `AUTH_SECRET`, `RESEND_API_KEY`, `STRIPE_SECRET_KEY`, `CRON_SECRET`), and deploy.
