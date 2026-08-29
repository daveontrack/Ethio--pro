# Ethio--pro

**Manage. Automate. Grow.** — EthioERP Pro is a multi-tenant Enterprise Resource Planning (ERP) suite that consolidates HR, sales, purchasing, inventory, accounting, CRM, project management, and expenses into a single web application. Built for Ethiopian businesses, it ships with VAT-aware transactions, local payroll (pension/tax), Teblirr-, CBE-, and Chapa-style payment methods, and role-based access control.

Built with **Next.js 16** (App Router), **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Better Auth**, **Prisma ORM**, **PostgreSQL on Supabase**, **Stripe**, **Arcjet**, and **Resend**.

---

## Highlights

- **Multi-tenant organizations** — each organization gets its own data, users, roles, and document numbering (COA, employees, products, customers, suppliers, projects…).
- **Role-based access control** — 30+ granular permissions (`Permission` → `RolePermission` → `OrganizationMember`), enforced server-side on every action.
- **Document numbering** — automatic sequential numbering per entity (`PR-0001`, `SO-0001`, `INV-0001`, `JE-0001`, `PAY-0001`, `PAYSLIP-0001`, …).
- **Accounts receivable / payable** — sales orders flow into invoices (VAT 15%) and payments; supplier invoices track partial payments and aging.
- **Double-entry accounting** — journal entries, chart of accounts, trial balance, and profit & loss computed from GL lines.
- **Payroll** — salary structures, payroll runs, and payslips with pension (7%) and income-tax (15%) deductions.
- **Inventory** — multi-warehouse balances, stock transfers, goods receipts, and transaction history.
- **Marketing site + auth** — public landing page, sign-up/sign-in with password or email OTP, organization onboarding.
- **Stripe-ready** — checkout checkouts for paid modules, sandbox/test-mode guarded.

## Modules

| Area | Modules |
| --- | --- |
| HR & Payroll | Employees, departments, branches, salary structures, attendance, leave requests (approvals), payroll periods/runs, payslips, employee documents |
| CRM | Customers & contacts, leads, opportunities, activities (calls/emails/meetings) |
| Sales | Quotations, sales orders, invoices, payments, credit tracking, sales returns |
| Purchasing | Suppliers, purchase requests, purchase orders, goods receipts, supplier invoices, supplier payments |
| Inventory | Product categories, products (SKU/barcode), warehouses, inventory balances, stock transfers, movement history, reorder levels |
| Accounting | Chart of accounts, journal entries (double-entry), trial balance, profit & loss, expenses |
| Projects | Projects, members, tasks with status/priority/progress, comments |
| Platform | Organizations, branches, settings, audit logs, notifications, approval workflow stubs |

## Tech Stack

- **Framework**: Next.js 16 (App Router, React Server Components, Server Actions)
- **Language**: TypeScript (strict)
- **Styling/UI**: Tailwind CSS, shadcn/ui (Radix + Lucide)
- **Auth**: Better Auth 1.3+ (password, email OTP) with server-action-friendly helpers
- **Database**: PostgreSQL via Prisma 6 ORM (Supabase-hosted; managed pooler + direct connection)
- **Payments**: Stripe (test-mode guarded)
- **Email**: Resend (OTP + transactional)
- **Security**: Arcjet (rate limiting/bot protection on auth endpoints)
- **File storage**: S3-compatible storage (Supabase Storage)

## Architecture Snapshot

```
app/
  (marketing)/          Public landing page            -> /
  (auth)/               sign-in, sign-up, otp-login
  (app)/                Authenticated ERP workspace    -> /<modules>
  post-auth/            Post-login org routing
  api/                  Route handlers (auth, stripe webhook)
actions/                Server actions per domain (org, hr, sales, purchase, ...)
components/erp/         App shell, sidebar, topbar, shared UI
lib/                    auth, permissions, accounting, inventory, numbers, audit, stripe
prisma/                 ORM schema, migrations, seed (demo data)
schemas/                Zod schemas shared by forms + actions
```

RBAC flow: `OrganizationMember` → `Role` → `RolePermission` → `Permission` keys. `requirePermission()` guards every server action and page (`lib/permissions.ts`).

Accounting flow: invoicing and expense actions post balanced `JournalEntry`/`JournalLine` rows; `getTrialBalance()` and `getProfitAndLoss()` aggregate the GL by account type.

## Getting Started

Requirements: Node.js 20+, a Supabase (or any PostgreSQL) project, and Git.

1. Clone and install:

   ```bash
   git clone https://github.com/daveontrack/Ethio--pro.git
   cd Ethio--pro
   npm install
   ```

2. Configure environment variables — copy `.env.example` to `.env` and fill in:

   - `DATABASE_URL` / `DIRECT_URL` — PostgreSQL connection strings (pooler/direct).
   - Better Auth secrets (`BETTER_AUTH_SECRET`, etc.).
   - Optional: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` + `STRIPE_SECRET_KEY` (must be `sk_test_…`), `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, Arcjet keys.

3. Apply the schema and seed demo data:

   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

4. Run:

   ```bash
   npm run dev      # http://localhost:3000
   ```

### Demo accounts (created by `npm run db:seed`)

| Email | Password | Role |
| --- | --- | --- |
| `admin@ethioerp.com` | `Admin123!` | SUPER_ADMIN |
| `manager@ethioerp.com` | `Password123!` | MANAGER |
| `accountant@ethioerp.com` | `Password123!` | ACCOUNTANT |
| `staff@ethioerp.com` | `Password123!` | EMPLOYEE |

The seed creates the demo organization **EthioERP Demo PLC** (`ethioerp-demo`) with employees, customers, suppliers, products, a chart of accounts, sales/purchase documents, payroll, and journal entries.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm start          # run the production build
npm run lint       # ESLint
npm test           # Jest tests
db:seed            # npx tsx prisma/seed.ts
```

## Deployment

- **Vercel** is recommended for the Next.js app (the marketing site is statically prerendered).
- **Supabase** hosts the PostgreSQL database. Use the connection pooler for `DATABASE_URL` and the direct connection for `DIRECT_URL` (Prisma migrations/`prisma migrate deploy`).
- Set `BETTER_AUTH_SECRET` and add your deployed origin to auth trusted origins.
- Stripe must run in **test mode** until real keys are supplied; the app refuses live secret keys.