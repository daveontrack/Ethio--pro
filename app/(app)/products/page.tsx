import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney } from "@/lib/helpers";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateProductDialog } from "./_components/create-product-dialog";
import { CreateCategoryDialog } from "./_components/create-category-dialog";

export default async function ProductsPage() {
  const ctx = await requirePermission("products.view");
  const canManage = ctx.permissions.includes("products.manage");

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { organizationId: ctx.organizationId },
      include: {
        category: true,
        balances: { select: { quantity: true } },
      },
      orderBy: { name: "asc" },
    }),
    canManage
      ? prisma.productCategory.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } })
      : [],
  ]);

  return (
    <Shell>
      <PageHeader title="Products" description="Catalog of goods and services you sell.">
        {canManage && (
          <>
            <CreateCategoryDialog />
            <CreateProductDialog categories={categories} />
          </>
        )}
      </PageHeader>

      {products.length === 0 ? (
        <EmptyState
          title="No products yet"
          description="Create products to start quoting, selling and tracking inventory."
          action={canManage ? <CreateProductDialog categories={categories} /> : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>On hand</TableHead>
                  <TableHead>Selling price</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => {
                  const onHand = p.balances.reduce((s, b) => s + Number(b.quantity), 0);
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-medium">{p.name}</div>
                        {p.brand && <div className="text-xs text-muted-foreground">{p.brand}</div>}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{p.sku ?? "—"}</TableCell>
                      <TableCell className="text-sm">{p.category?.name ?? "—"}</TableCell>
                      <TableCell className="text-sm tabular-nums">
                        {onHand} {p.unit}
                      </TableCell>
                      <TableCell className="text-sm font-medium tabular-nums">
                        {p.sellingPrice != null ? formatMoney(Number(p.sellingPrice), "ETB") : "—"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.isActive ? "ACTIVE" : "INACTIVE"} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </Shell>
  );
}