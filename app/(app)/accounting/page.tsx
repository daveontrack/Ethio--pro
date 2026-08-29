import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { KpiCard } from "@/components/erp/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getTrialBalance, getProfitAndLoss } from "@/lib/accounting";
import { formatMoney } from "@/lib/helpers";
import { Wallet, TrendingUp, AlertCircle } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ManualJournalDialog } from "./_components/manual-journal-dialog";

export default async function AccountingPage() {
  const ctx = await requirePermission("accounting.view");
  const canManage = ctx.permissions.includes("accounting.manage");

  const [accounts, trialBalance, pnl, journals] = await Promise.all([
    prisma.gLAccount.findMany({
      where: { organizationId: ctx.organizationId, isActive: true },
      orderBy: [{ type: "asc" }, { code: "asc" }],
    }),
    getTrialBalance(ctx.organizationId),
    getProfitAndLoss(ctx.organizationId),
    prisma.journalEntry.findMany({
      where: { organizationId: ctx.organizationId },
      include: { lines: { include: { account: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <Shell>
      <PageHeader title="Accounting" description="Chart of accounts, trial balance and journal entries.">
        {canManage && <ManualJournalDialog accounts={accounts} />}
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          label="Revenue"
          value={formatMoney(pnl.revenue, "ETB")}
          icon={<TrendingUp className="size-4" />}
          color="success"
        />
        <KpiCard label="Expenses" value={formatMoney(pnl.expenses, "ETB")} icon={<Wallet className="size-4" />} color="danger" />
        <KpiCard
          label="Net income"
          value={formatMoney(pnl.netIncome, "ETB")}
          icon={<AlertCircle className="size-4" />}
          color={pnl.netIncome >= 0 ? "success" : "danger"}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Trial balance</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Debit</TableHead>
                <TableHead className="text-right">Credit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trialBalance.map((line) => (
                <TableRow key={line.code}>
                  <TableCell className="font-mono text-xs">{line.code}</TableCell>
                  <TableCell className="text-sm">{line.name}</TableCell>
                  <TableCell className="text-xs uppercase text-muted-foreground">{line.type}</TableCell>
                  <TableCell className="text-right tabular-nums">{line.debit ? formatMoney(line.debit, "ETB") : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{line.credit ? formatMoney(line.credit, "ETB") : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent journal entries</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {journals.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground">
              No journal entries yet. They are created automatically when invoices, payments and expenses are posted.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Lines</TableHead>
                  <TableHead>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {journals.map((j) => (
                  <TableRow key={j.id}>
                    <TableCell className="font-mono text-xs font-medium">#{j.number}</TableCell>
                    <TableCell className="text-sm">{j.description ?? "—"}</TableCell>
                    <TableCell className="text-sm tabular-nums">{j.lines.length}</TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {formatMoney(j.lines.reduce((s, l) => s + Number(l.debit), 0), "ETB")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </Shell>
  );
}