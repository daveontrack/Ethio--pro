"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Users,
  Target,
  TrendingUp,
  FileText,
  ShoppingCart,
  Receipt,
  Package,
  Warehouse,
  Truck,
  ClipboardList,
  PackageSearch,
  BookOpen,
  CreditCard,
  Wallet,
  UserRound,
  CalendarCheck,
  CalendarDays,
  Banknote,
  FolderKanban,
  BarChart3,
  Bell,
  ScrollText,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Building2,
  Users,
  Target,
  TrendingUp,
  FileText,
  ShoppingCart,
  Receipt,
  Package,
  Warehouse,
  Truck,
  ClipboardList,
  PackageSearch,
  BookOpen,
  CreditCard,
  Wallet,
  UserRound,
  CalendarCheck,
  CalendarDays,
  Banknote,
  FolderKanban,
  BarChart3,
  Bell,
  ScrollText,
  Settings,
};

export const NAV_ITEMS = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
      { href: "/organizations", label: "Organization", icon: "Building2" },
    ],
  },
  {
    label: "Sales & CRM",
    items: [
      { href: "/customers", label: "Customers", icon: "Users" },
      { href: "/leads", label: "Leads", icon: "Target" },
      { href: "/opportunities", label: "Opportunities", icon: "TrendingUp" },
      { href: "/quotations", label: "Quotations", icon: "FileText" },
      { href: "/sales-orders", label: "Sales Orders", icon: "ShoppingCart" },
      { href: "/invoices", label: "Invoices", icon: "Receipt" },
    ],
  },
  {
    label: "Catalog & Supply",
    items: [
      { href: "/products", label: "Products", icon: "Package" },
      { href: "/warehouses", label: "Warehouses", icon: "Warehouse" },
      { href: "/inventory", label: "Inventory", icon: "PackageSearch" },
      { href: "/suppliers", label: "Suppliers", icon: "Truck" },
      { href: "/purchase-requests", label: "Purchase Requests", icon: "ClipboardList" },
      { href: "/purchase-orders", label: "Purchase Orders", icon: "PackageSearch" },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/accounting", label: "Accounting", icon: "BookOpen" },
      { href: "/payments", label: "Payments", icon: "CreditCard" },
      { href: "/expenses", label: "Expenses", icon: "Wallet" },
    ],
  },
  {
    label: "People & Projects",
    items: [
      { href: "/employees", label: "Employees", icon: "UserRound" },
      { href: "/attendance", label: "Attendance", icon: "CalendarCheck" },
      { href: "/leave", label: "Leave", icon: "CalendarDays" },
      { href: "/payroll", label: "Payroll", icon: "Banknote" },
      { href: "/projects", label: "Projects", icon: "FolderKanban" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/reports", label: "Reports", icon: "BarChart3" },
      { href: "/notifications", label: "Notifications", icon: "Bell" },
      { href: "/audit-logs", label: "Audit Logs", icon: "ScrollText" },
      { href: "/settings", label: "Settings", icon: "Settings" },
    ],
  },
];

export function AppSidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center border-b px-5">
        <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <BookOpen className="size-4" />
          </div>
          <span className="text-sm font-bold tracking-tight">EthioERP Pro</span>
        </Link>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto p-4">
        {NAV_ITEMS.map((group) => (
          <div key={group.label}>
            <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = ICONS[item.icon] ?? LayoutDashboard;
                const active =
                  pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );
}