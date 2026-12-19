"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { UserButton, useUser } from "@clerk/nextjs";
import {
  LayoutDashboard,
  Mic,
  Zap,
  History,
  BarChart3,
  Settings,
  Plus,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/quick-practice", label: "Quick practice", icon: Zap },
  { href: "/dashboard/interviews", label: "My interviews", icon: Mic },
  { href: "/dashboard/history", label: "History", icon: History },
  { href: "/dashboard/performance", label: "Performance", icon: BarChart3 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export default function DashboardShell({ children }) {
  const pathname = usePathname();
  const { user } = useUser();
  const accountName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.primaryEmailAddress?.emailAddress ||
    "Account";

  return (
    <div className="relative flex min-h-screen bg-[#050608] text-white">
      {/* Subtle top-right ambient glow matching Dashboard.html */}
      <div
        className="ambient-glow"
        style={{ width: 520, height: 260, right: -60, top: -120, opacity: 0.25 }}
      />

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden h-screen w-[240px] flex-col justify-between border-r border-[#1f1e2a] bg-[#0a0b0f] px-3.5 py-5 md:flex">
        <div>
          <Link href="/" className="block px-2">
            <BrandLogo />
          </Link>

          <nav className="mt-7 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#151822] text-white"
                      : "text-[#8f94a6] hover:bg-[#151822]/60 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#1f1e2a] pt-4 px-2">
          <Link
            href="/dashboard/interviews/new"
            className="btn-white w-full justify-center text-xs h-9"
          >
            <Plus className="h-3.5 w-3.5" />
            New interview
          </Link>
          <div className="flex items-center gap-3 pt-1">
            <Suspense fallback={<div className="h-8 w-8 rounded-full bg-[#151822]" />}>
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "h-8 w-8 ring-1 ring-[#1f1e2a]",
                  },
                }}
              />
            </Suspense>
            <span className="min-w-0 truncate text-xs text-[#8f94a6]" title={accountName}>
              {accountName}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col md:pl-[240px]">
        <header className="flex items-center justify-between border-b border-[#1f1e2a] bg-[#0a0b0f] px-4 py-3 md:hidden">
          <Link href="/dashboard">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/dashboard/interviews/new" className="btn-white h-8 px-3 text-xs">
              + New
            </Link>
            <Suspense fallback={null}>
              <UserButton />
            </Suspense>
          </div>
        </header>

        <main className="relative z-10 flex-1 px-5 py-8 md:px-12 md:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
