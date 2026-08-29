"use client";

import { useState } from "react";
import { AppSidebarContent } from "./app-sidebar";
import { Topbar } from "./topbar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";

export function AppShell({
  topbarProps,
  children,
}: {
  topbarProps: Omit<React.ComponentProps<typeof Topbar>, "onMenuClick">;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full">
      <aside className="hidden w-60 shrink-0 border-r bg-background lg:block">
        <div className="sticky top-0 h-screen">
          <AppSidebarContent />
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <AppSidebarContent onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar {...topbarProps} onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
        <footer className="border-t px-6 py-4 text-xs text-muted-foreground">
          EthioERP Pro — Manage. Automate. Grow. © {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}