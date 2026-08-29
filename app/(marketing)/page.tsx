import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Building2,
  CheckCircle2,
  Files,
  FileText,
  Handshake,
  LayoutDashboard,
  LifeBuoy,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const modules = [
  { icon: LayoutDashboard, title: "Dashboards", description: "Live KPIs for revenue, cash, inventory and payroll in one place." },
  { icon: Files, title: "CRM & Sales", description: "Leads, opportunities, quotations, sales orders and invoices end to end." },
  { icon: Boxes, title: "Inventory", description: "Products, warehouses, stock levels, reorder alerts and valuation." },
  { icon: Truck, title: "Procurement", description: "Purchase requests, purchase orders, GRNs and supplier payables." },
  { icon: Wallet, title: "Finance & Payments", description: "Expenses, payments, journals, chart of accounts and reports." },
  { icon: Users, title: "HR & Payroll", description: "Employees, attendance, leave, appraisals, payslips and taxes." },
  { icon: BarChart3, title: "Reports", description: "Sales, inventory, tax and payroll reporting built in." },
  { icon: ShieldCheck, title: "Audit & Security", description: "Role-based access, audit trail and approval workflows." },
];

const features = [
  { icon: Zap, title: "Stripe-powered payments", description: "Send invoice links and collect card payments with automatic reconciliation." },
  { icon: Handshake, title: "Team & roles", description: "Super admin, manager, accountant and employee roles with granular permissions." },
  { icon: Building2, title: "Multi-branch ready", description: "Organize branches, departments and warehouses for multi-site operations." },
  { icon: LifeBuoy, title: "OTP sign in", description: "Secure email OTP and password authentication — no external accounts required." },
];

export default function MarketingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            EthioERP Pro
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground sm:flex">
            <Link href="#modules" className="hover:text-foreground">Modules</Link>
            <Link href="#features" className="hover:text-foreground">Why EthioERP</Link>
            <Link href="#pricing" className="hover:text-foreground">Pricing</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/sign-up">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-6 gap-1.5">
              <Sparkles className="size-3.5" />
              Built for Ethiopian businesses, SMEs and institutions
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
              Manage. Automate. Grow.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              EthioERP Pro brings accounting, inventory, sales, HR and payroll
              together in one secure platform — so your org runs on one source
              of truth, not a pile of spreadsheets.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/sign-up">
                  Start free
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="#modules">Explore modules</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Demo users are pre-seeded — sign in to explore every module.
            </p>
          </div>
        </section>

        <section id="modules" className="border-y bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">
                Every department, one app
              </h2>
              <p className="mt-4 text-muted-foreground">
                Integrate your sales, procurement and finance flows so nothing
                falls through the cracks.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {modules.map((m) => (
                <Card key={m.title}>
                  <CardHeader>
                    <m.icon className="size-6 text-primary" />
                    <CardTitle className="text-base">{m.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{m.description}</CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">
              Why organizations choose EthioERP
            </h2>
            <p className="mt-4 text-muted-foreground">
              Security and simplicity, without the enterprise price tag.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2">
            {features.map((f) => (
              <Card key={f.title}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <f.icon className="size-5 text-primary" />
                    <CardTitle className="text-base">{f.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription>{f.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section id="pricing" className="border-y bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">
                Simple, transparent pricing
              </h2>
              <p className="mt-4 text-muted-foreground">
                Start with the demo workspace, then scale as you grow.
              </p>
            </div>
            <div className="mx-auto mt-12 grid max-w-4xl gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Starter</CardTitle>
                  <CardDescription>For small teams taking control of operations.</CardDescription>
                  <div className="mt-4 text-4xl font-bold">
                    Free{" "}
                    <span className="text-base font-normal text-muted-foreground">
                      demo workspace
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" /> Full module access</p>
                  <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" /> Seeded demo data</p>
                  <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" /> Up to 5 users</p>
                </CardContent>
              </Card>
              <Card className="border-primary/40">
                <CardHeader>
                  <CardTitle>Business</CardTitle>
                  <CardDescription>For growing enterprises that need everything.</CardDescription>
                  <div className="mt-4 text-4xl font-bold">
                    {"Let's talk"}{" "}
                    <span className="text-base font-normal text-muted-foreground">
                      per organization
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" /> Unlimited users & branches</p>
                  <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" /> Stripe payment collection</p>
                  <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" /> Priority support</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <FileText className="mx-auto size-10 text-primary" />
            <h2 className="mt-6 text-3xl font-bold tracking-tight">
              From invoices to payslips, under control
            </h2>
            <p className="mt-4 text-muted-foreground">
              Quotations become sales orders, sales orders become invoices,
              payments reconcile automatically, and payroll runs on time —
              every month.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/sign-in">
                  Sign in to the demo
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/sign-up">Create an account</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="size-3.5" />
            </span>
            EthioERP Pro — Manage. Automate. Grow.
          </p>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} EthioERP Pro. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}