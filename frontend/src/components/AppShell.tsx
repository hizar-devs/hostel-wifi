"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { Sidebar } from "@/components/Sidebar";
import { TopHeader } from "@/components/TopHeader";
import { DEMO_NOTIFICATIONS, NAV_ITEMS } from "@/data/mockDashboardData";
import type { NavItemId } from "@/types/dashboard";

interface AppShellProps {
  activeId: NavItemId;
  title?: string;
  subtitle?: string;
  children: ReactNode;
}

export function AppShell({
  activeId,
  title,
  subtitle,
  children,
}: AppShellProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const drawerId = useId();
  const drawerRef = useRef<HTMLDialogElement>(null);

  const activeItem =
    NAV_ITEMS.find((item) => item.id === activeId) ?? NAV_ITEMS[0];

  function openDrawer() {
    const dialog = drawerRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setIsDrawerOpen(true);
  }

  function closeDrawer() {
    const dialog = drawerRef.current;
    if (!dialog || !dialog.open) return;
    dialog.close();
  }

  return (
    <div className="flex min-h-dvh bg-[#060d1b] text-slate-100">
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-72 shrink-0 lg:sticky lg:top-0 lg:block lg:h-dvh">
        <Sidebar items={NAV_ITEMS} activeId={activeId} />
      </aside>

      {/* Mobile navigation drawer using native modal <dialog> */}
      <dialog
        ref={drawerRef}
        id={drawerId}
        aria-label="HostelNet navigation drawer"
        onClose={() => setIsDrawerOpen(false)}
        onClick={(event) => {
          if (event.target === drawerRef.current) {
            closeDrawer();
          }
        }}
        className="drawer-dialog lg:hidden"
      >
        <div className="h-dvh w-[min(18rem,82dvw)]">
          <Sidebar
            items={NAV_ITEMS}
            activeId={activeId}
            onCloseMobile={closeDrawer}
            showCloseButton
          />
        </div>
      </dialog>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          title={title ?? activeItem.label}
          subtitle={subtitle ?? activeItem.description}
          notifications={DEMO_NOTIFICATIONS}
          isDrawerOpen={isDrawerOpen}
          drawerId={drawerId}
          onOpenDrawer={openDrawer}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
