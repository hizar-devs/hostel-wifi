"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BellIcon, MenuIcon } from "@/components/icons";
import type { NetworkNotification } from "@/types/dashboard";

interface TopHeaderProps {
  title: string;
  subtitle: string;
  notifications: NetworkNotification[];
  isDrawerOpen: boolean;
  drawerId: string;
  onOpenDrawer: () => void;
}

export function TopHeader({
  title,
  subtitle,
  notifications,
  isDrawerOpen,
  drawerId,
  onOpenDrawer,
}: TopHeaderProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationPanelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notificationsOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
      }
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [notificationsOpen]);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#070f1e]/90 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        {/* Left: Mobile drawer trigger + Dashboard title & welcome message */}
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
            aria-expanded={isDrawerOpen}
            aria-controls={drawerId}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-200 transition-colors hover:border-blue-500/40 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 lg:hidden"
          >
            <MenuIcon className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                {title}
              </h1>
              <span className="inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-medium text-blue-300 ring-1 ring-blue-500/30">
                Demo Mode
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-400">
              Welcome back, Admin — {subtitle}
            </p>
          </div>
        </div>

        {/* Right: Notification icon + Admin profile section */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div ref={containerRef} className="relative">
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label={`Notifications (${notifications.length} demonstration alerts)`}
              aria-expanded={notificationsOpen}
              aria-controls={notificationPanelId}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/90 text-slate-300 transition-colors hover:border-blue-500/40 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <BellIcon className="h-5 w-5" />
              {notifications.length > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-400 ring-2 ring-slate-900"
                />
              ) : null}
            </button>

            {notificationsOpen ? (
              <div
                id={notificationPanelId}
                role="region"
                aria-label="Demonstration notifications"
                className="absolute right-0 mt-2 w-80 max-w-[calc(100dvw-2rem)] rounded-2xl border border-slate-800 bg-[#0b1528] p-4 shadow-2xl shadow-black/50"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <p className="text-sm font-semibold text-white">
                    Alerts & Activity
                  </p>
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                    Demo Data
                  </span>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {notifications.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-slate-100">
                          {item.title}
                        </p>
                        <span
                          className={[
                            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
                            item.severity === "warning"
                              ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
                              : "bg-blue-500/15 text-blue-300 ring-1 ring-blue-500/30",
                          ].join(" ")}
                        >
                          {item.severity === "warning" ? "Load" : "Info"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {item.description}
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        {item.timeAgo}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-800/90 bg-slate-900/70 px-3 py-1.5">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 text-xs font-semibold text-white shadow-sm"
            >
              HA
            </div>
            <div className="hidden sm:block leading-tight">
              <p className="text-sm font-medium text-white">Hostel Admin</p>
              <p className="text-xs text-slate-400">Network Operations</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
