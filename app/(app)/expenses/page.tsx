import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatDate } from "@/lib/helpers";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateExpenseDialog } from "./_components/create-expense-dialog";
import { ExpenseActions } from "./_components/expense-actions";

export default async function ExpensesPage() {
  const ctx = await requirePermission("expenses.view");
  const canManage = ctx.permissions.includes("expenses.manage");
  const canApprove = ctx.permissions.includes("expenses.approve");

  const [expenses, departments] = await Promise.all([
    prisma.expense.findMany({
      where: { organizationId: ctx.organizationId },
      include: { department: true, employee: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.department.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
  ]);

  return (
    <Shell>
      <PageHeader title="Expenses" description="Company spending and reimbursements.">
        {canManage && <CreateExpenseDialog departments={departments} />}
      </PageHeader>

      {expenses.length === 0 ? (
        <EmptyState
          title="No expenses yet"
          description="Record business spending to track it against your budget."
          action={canManage ? <CreateExpenseDialog departments={departments} /> : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  {(canApprove || canManage) && <TableHead className="w-24" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.description ?? "Untitled expense"}</TableCell>
                    <TableCell className="text-sm">{e.category.replace(/_/g, " ").toLowerCase()}</TableCell>
                    <TableCell className="text-sm">{e.department?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(e.expenseDate)}</TableCell>
                    <TableCell className="text-sm font-semibold tabular-nums">
                      {formatMoney(Number(e.amount), "ETB")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={e.status} />
                    </TableCell>
                    {(canApprove || canManage) && (
                      <TableCell>
                        <ExpenseActions id={e.id} status={e.status} canApprove={canApprove} />
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </Shell>
  );
}