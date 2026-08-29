# Ethio--pro

Manage. Automate. Grow.

EthioERP Pro is a multi-tenant ERP suite covering HR & payroll, sales, purchasing, inventory, accounting, CRM, projects, and expenses — built with **Next.js 16**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Better Auth**, **Prisma**, **PostgreSQL on Supabase**, and **Stripe**.

## Quick start

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables (see `.env.example`): Supabase `DATABASE_URL`, Better Auth secrets, and Stripe keys.

3. Push the schema and seed demo data:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. Run the app:

   ```bash
   npm run dev
   ```

Open http://localhost:3000.