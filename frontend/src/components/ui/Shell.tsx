"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button, Loading } from "@/components/ui/kit";
import { homeFor, useAuth, type Role } from "@/lib/auth";
import { useApi } from "@/lib/useApi";

interface NavItem {
  href: string;
  label: string;
  adminOnly?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { href: "/", label: "Dashboard" },
  { href: "/students", label: "Students" },
  { href: "/rooms", label: "Rooms" },
  { href: "/wifi-accounts", label: "Wi-Fi accounts" },
  { href: "/access-points", label: "Access points" },
  { href: "/complaints", label: "Complaints" },
  { href: "/payments", label: "Fees & payments" },
  { href: "/announcements", label: "Announcements" },
  { href: "/notifications", label: "Notifications" },
  { href: "/wardens", label: "Wardens & admins", adminOnly: true },
  { href: "/settings", label: "Settings", adminOnly: true },
  { href: "/audit-log", label: "Audit log", adminOnly: true },
  { href: "/account", label: "My account" },
];

const STUDENT_NAV: NavItem[] = [
  { href: "/portal", label: "My overview" },
  { href: "/portal/complaints", label: "My complaints" },
  { href: "/portal/payments", label: "My fees" },
  { href: "/portal/notifications", label: "Notices" },
  { href: "/portal/account", label: "My account" },
];

function UnreadBadge({ path, href }: { path: string; href: string }) {
  const { data } = useApi<{ isRead: boolean }[]>(path);
  const unread = data?.filter((n) => !n.isRead).length ?? 0;
  if (unread === 0) return null;
  return (
    <Link href={href} className="relative rounded-full bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white" aria-label={`${unread} unread notifications`}>
      {unread} new
    </Link>
  );
}

export function Shell({ role, title, children }: { role: "staff-side" | "student"; title: string; children: ReactNode }) {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const allowed: Role[] = role === "student" ? ["student"] : ["admin", "staff"];
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (!allowed.includes(user.role)) router.replace(homeFor(user.role));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user, router, role]);

  if (loading || !user || !allowed.includes(user.role)) {
    return (
      <div className="min-h-dvh bg-[#060d1b]">
        <Loading label="Checking your session…" />
      </div>
    );
  }

  const nav = role === "student" ? STUDENT_NAV : ADMIN_NAV.filter((item) => !item.adminOnly || user.role === "admin");
  const isActive = (href: string) => (href === "/" || href === "/portal" ? pathname === href : pathname.startsWith(href));

  const links = (
    <nav aria-label="Main" className="flex flex-col gap-1 p-3">
      {nav.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          prefetch={false}
          onClick={() => setMenuOpen(false)}
          aria-current={isActive(item.href) ? "page" : undefined}
          className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
            isActive(item.href) ? "bg-blue-600/20 text-blue-200" : "text-slate-300 hover:bg-slate-800/70"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-dvh bg-[#060d1b] text-slate-100">
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 bg-[#0a1324] lg:block">
        <div className="border-b border-slate-800 px-5 py-5">
          <p className="text-lg font-semibold text-white">HostelNet</p>
          <p className="text-xs text-slate-400">{role === "student" ? "Student portal" : "Hostel administration"}</p>
        </div>
        {links}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-800 bg-[#0a1324]/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((v) => !v)}
            >
              Menu
            </button>
            <span className="text-sm text-slate-400">{title}</span>
          </div>
          <div className="flex items-center gap-3">
            <UnreadBadge path={role === "student" ? "/me/notifications" : "/notifications?unread=1"} href={role === "student" ? "/portal/notifications" : "/notifications"} />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-white">{user.name}</p>
              <p className="text-xs text-slate-400">{user.role === "staff" ? "Warden" : user.role === "admin" ? "Administrator" : "Student"}</p>
            </div>
            <Button
              variant="secondary"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
            >
              Sign out
            </Button>
          </div>
        </header>
        {menuOpen && (
          <div id="mobile-nav" className="border-b border-slate-800 bg-[#0a1324] lg:hidden">
            {links}
          </div>
        )}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
