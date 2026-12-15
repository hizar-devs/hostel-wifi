"use client";

import Link from "next/link";
import {
  CloseIcon,
  HostelNetLogoIcon,
  getNavIcon,
} from "@/components/icons";
import type { NavItem, NavItemId } from "@/types/dashboard";

interface SidebarProps {
  items: NavItem[];
  activeId: NavItemId;
  onCloseMobile?: () => void;
  showCloseButton?: boolean;
}

function getNavHref(id: NavItemId): string {
  if (id === "dashboard") return "/";
  if (id === "students") return "/students";
  if (id === "rooms") return "/rooms";
  if (id === "wifi-accounts") return "/wifi-accounts";
  if (id === "access-points") return "/access-points";
  return `/?section=${id}`;
}

export function Sidebar({
  items,
  activeId,
  onCloseMobile,
  showCloseButton = false,
}: SidebarProps) {
  return (
    <div className="flex h-full flex-col bg-[#081020] text-slate-200 border-r border-slate-800/80">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-slate-800/80">
        <Link
          href="/"
          onClick={() => onCloseMobile?.()}
          className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 ring-1 ring-blue-500/30 shadow-sm shadow-blue-950/50">
            <HostelNetLogoIcon className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-semibold tracking-tight text-white">
              HostelNet
            </p>
            <p className="truncate text-xs text-slate-400">
              Smart Wi-Fi Admin
            </p>
          </div>
        </Link>

        {showCloseButton && onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            autoFocus
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Primary navigation */}
      <nav
        aria-label="Primary"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Management
        </p>
        <ul className="space-y-1">
          {items.map((item) => {
            const isActive = item.id === activeId;
            return (
              <li key={item.id}>
                <Link
                  href={getNavHref(item.id)}
                  onClick={() => onCloseMobile?.()}
                  aria-current={isActive ? "page" : undefined}
                  className={[
                    "group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all duration-150",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400",
                    isActive
                      ? "bg-blue-600/15 text-white ring-1 ring-blue-500/40 shadow-sm"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100",
                  ].join(" ")}
                >
                  <span
                    aria-hidden="true"
                    className={[
                      "absolute left-0 top-2 bottom-2 w-1 rounded-r-full transition-opacity",
                      isActive
                        ? "bg-blue-400 opacity-100"
                        : "bg-blue-400/50 opacity-0 group-hover:opacity-40",
                    ].join(" ")}
                  />
                  <span
                    className={[
                      "shrink-0 transition-colors",
                      isActive
                        ? "text-blue-400"
                        : "text-slate-400 group-hover:text-blue-300",
                    ].join(" ")}
                  >
                    {getNavIcon(item.id, "h-5 w-5")}
                  </span>
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Sidebar footer status card */}
      <div className="p-4 border-t border-slate-800/80">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-300">
              Demo Environment
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-2 py-0.5 text-[11px] font-medium text-blue-300 ring-1 ring-blue-500/30">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-blue-400"
              />
              Simulated
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Displaying sample hostel network metrics for UI review.
          </p>
        </div>
      </div>
    </div>
  );
}
