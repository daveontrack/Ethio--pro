import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/helpers";
import { CreateWarehouseDialog } from "./_components/create-warehouse-dialog";

export default async function WarehousesPage() {
  const ctx = await requirePermission("warehouses.view");
  const canManage = ctx.permissions.includes("warehouses.manage");

  const [warehouses, branches] = await Promise.all([
    prisma.warehouse.findMany({
      where: { organizationId: ctx.organizationId },
      include: {
        branch: true,
        balances: { select: { quantity: true, avgCost: true } },
      },
      orderBy: { name: "asc" },
    }),
    canManage
      ? prisma.branch.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } })
      : [],
  ]);

  return (
    <Shell>
      <PageHeader title="Warehouses" description="Locations where your stock is stored.">
        {canManage && <CreateWarehouseDialog branches={branches} />}
      </PageHeader>

      {warehouses.length === 0 ? (
        <EmptyState
          title="No warehouses yet"
          description="Create at least one warehouse to track inventory balances."
          action={canManage ? <CreateWarehouseDialog branches={branches} /> : undefined}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {warehouses.map((w) => {
            const value = w.balances.reduce((s, b) => s + Number(b.quantity) * Number(b.avgCost), 0);
            const count = w.balances.length;
            return (
              <Card key={w.id}>
                <CardContent className="space-y-2 p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{w.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {w.code ?? "—"} · {w.branch?.name ?? "No branch"}
                      </p>
                    </div>
                    {w.isDefault && <Badge variant="secondary">Main</Badge>}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Stock items</p>
                      <p className="font-semibold tabular-nums">{count}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Value</p>
                      <p className="font-semibold tabular-nums">{formatMoney(value, "ETB")}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </Shell>
  );
}