"use client";

import { useState, useEffect, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Toaster } from "sonner";
import type { User } from "@supabase/supabase-js";
import {
  Bank,
  ChartLineUp,
  ClipboardText,
  GearSix,
  Receipt,
  Compass,
  House,
  Kanban,
  LinkSimpleHorizontal,
  List,
  MegaphoneSimple,
  ShieldCheck,
  SidebarSimple,
  Trophy,
  UsersThree,
  Wallet,
  X,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase";
import RealtimeBalance from "@/components/RealtimeBalance";
import NotificationBell from "@/components/NotificationBell";
import { cn } from "@/components/ui";
import ProfileButton, { type ProfileSummary } from "@/components/ProfileCard";
import { MODE_HOME, isBrandPath, modeFromAccountType, useStoredMode, type AppMode } from "@/lib/appMode";

interface NavItem {
  href: string;
  label: string;
  // Phosphor: outline when idle, filled on the current page
  icon: PhosphorIcon;
  // Also active on sub-pages (e.g. /discover/[id])
  prefix?: boolean;
  // Also active on these other paths (and their sub-pages)
  also?: string[];
}

interface NavGroupDef {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroupDef[] = [
  {
    label: "Explore",
    items: [
      { href: "/dashboard", label: "Home", icon: House },
      { href: "/tasks", label: "Campaigns", icon: MegaphoneSimple },
      { href: "/discover", label: "Discover", icon: Compass, prefix: true },
      { href: "/submissions", label: "Submissions", icon: ClipboardText },
      { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
    ],
  },
  {
    label: "My work",
    items: [
      { href: "/withdraw", label: "Earnings", icon: Wallet },
    ],
  },
];

// The brand side (decided 2026-12-03): switched to from the profile.
// Campaigns also covers the builder and manage pages under /order.
const BRAND_GROUPS: NavGroupDef[] = [
  {
    label: "Brand",
    items: [
      { href: "/brand", label: "Home", icon: House },
      { href: "/brand/campaigns", label: "Campaigns", icon: MegaphoneSimple, prefix: true, also: ["/order"] },
      { href: "/brand/analytics", label: "Analytics", icon: ChartLineUp },
      { href: "/brand/creators", label: "Creators", icon: UsersThree },
      { href: "/brand/finance", label: "Finance", icon: Receipt },
      { href: "/brand/settings", label: "Settings", icon: GearSix },
    ],
  },
];

const ADMIN_GROUP: NavGroupDef = {
  label: "Admin",
  items: [
    { href: "/admin", label: "Review submissions", icon: ShieldCheck },
    { href: "/admin/campaigns", label: "Manage campaigns", icon: Kanban },
    { href: "/admin/creators", label: "Creators", icon: UsersThree },
    { href: "/admin/payouts", label: "Manage payouts", icon: Bank, prefix: true },
    { href: "/admin/links", label: "Links", icon: LinkSimpleHorizontal, prefix: true },
  ],
};

// Pages that render full-screen without the sidebar
// /order/new: the campaign builder runs in focus mode with its own top bar
// /welcome: creator onboarding, straight after sign-up
// /reset-password, /new-password: "Forgot your password?"
const BARE_ROUTES = ["/login", "/register", "/order/new", "/welcome", "/reset-password", "/new-password"];

// Desktop collapsed state, remembered between visits in localStorage
const COLLAPSE_KEY = "vc-sidebar-collapsed";
const collapseListeners = new Set<() => void>();
let memoryCollapsed = false;

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return memoryCollapsed;
  }
}

function writeCollapsed(value: boolean) {
  memoryCollapsed = value;
  try {
    localStorage.setItem(COLLAPSE_KEY, value ? "1" : "0");
  } catch {
    // Storage blocked, the toggle only lasts until the next reload
  }
  collapseListeners.forEach((listener) => listener());
}

function subscribeCollapsed(listener: () => void) {
  collapseListeners.add(listener);
  return () => collapseListeners.delete(listener);
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const storedMode = useStoredMode();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);

  const pathname = usePathname();
  const bare = BARE_ROUTES.includes(pathname);

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setUser(user);
      if (!user) {
        setIsAdmin(false);
        setProfile(null);
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("is_admin, username")
        .eq("id", user.id)
        .single();

      setIsAdmin(Boolean(data?.is_admin));
      setProfile(data ? { is_admin: data.is_admin, username: data.username } : null);
    }

    loadProfile();
  }, [pathname]);

  const toggleCollapsed = () => writeCollapsed(!collapsed);

  // Close the mobile sidebar whenever the page changes
  // (adjusting state during render is React's recommended pattern for this)
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setSidebarOpen(false);
  }

  // Prevent background scrolling while the mobile sidebar is open
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  const toaster = (
    <Toaster
      position="top-center"
      richColors
      toastOptions={{ className: "font-sans" }}
    />
  );

  if (bare) {
    return (
      <>
        {children}
        {toaster}
      </>
    );
  }

  // Brand pages always show the brand menu; elsewhere the side last chosen
  const mode: AppMode = isBrandPath(pathname)
    ? "brand"
    : storedMode ?? modeFromAccountType(user?.user_metadata?.account_type);
  const baseGroups = mode === "brand" ? BRAND_GROUPS : NAV_GROUPS;
  const groups = isAdmin ? [...baseGroups, ADMIN_GROUP] : baseGroups;
  const home = MODE_HOME[mode];
  // The mobile drawer always shows labels, whatever the desktop setting
  const slim = collapsed && !sidebarOpen;

  return (
    <>
      {/* ============ MOBILE TOP BAR ============ */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-ink-200/70 bg-white/80 px-4 backdrop-blur-xl md:hidden">
        <Brand href={home} />
        <div className="flex items-center gap-1">
          <NotificationBell align="right" />
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2.5 text-ink-700 hover:bg-ink-100"
            aria-label="Open menu"
          >
            <List className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* ============ MOBILE BACKDROP ============ */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink-950/40 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ============ SIDEBAR ============ */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-50 flex h-full w-72 flex-col border-r border-ink-200/70 bg-white",
          "transition-[transform,width] duration-300 ease-out md:translate-x-0",
          collapsed ? "md:w-[72px]" : "md:w-64",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center justify-between px-4",
            slim && "md:justify-center"
          )}
        >
          <div className={cn("flex items-center gap-1", slim && "md:hidden")}>
            <Brand href={home} />
          </div>
          {/* Desktop only: phones have the bell in the top bar */}
          <div className={cn("ml-auto mr-1 hidden md:block", slim && "md:hidden")}>
            <NotificationBell />
          </div>
          <button
            type="button"
            onClick={toggleCollapsed}
            className="hidden rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 md:block"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <SidebarSimple className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-ink-500 hover:bg-ink-100 hover:text-ink-900 md:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Profile, at the top: Creator or Brand. Opens the details, the
            creator / brand switch, privacy and terms, and the theme */}
        {user && (
          <div className={cn("shrink-0 px-3 pt-1", slim && "md:px-2")}>
            <ProfileButton
              user={user}
              profile={profile}
              variant="side"
              side={mode}
              compact={slim}
              onSaved={(saved, username) => {
                setUser(saved);
                setProfile((prev) => (prev ? { ...prev, username } : prev));
              }}
            />
          </div>
        )}

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6 pt-3">
          {groups.map((group) => (
            <NavGroup key={group.label} {...group} pathname={pathname} slim={slim} />
          ))}
        </nav>

        {isAdmin && (
          <div className={cn("shrink-0 p-3", slim && "md:hidden")}>
            <RealtimeBalance />
          </div>
        )}

      </aside>

      {/* ============ MAIN CONTENT ============ */}
      <main
        className={cn(
          "min-h-screen pt-16 transition-[margin] duration-300 ease-out md:pt-0",
          collapsed ? "md:ml-[72px]" : "md:ml-64"
        )}
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:px-10">
          {children}
        </div>
      </main>

      {toaster}
    </>
  );
}

function Brand({ href }: { href: string }) {
  return (
    <Link href={href} className="flex items-center" aria-label="Visibility Campaigns home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/v2/visibility-campaigns-logo-light.svg"
        alt="Visibility Campaigns"
        className="h-8 w-auto dark:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/v2/visibility-campaigns-logo-dark.svg"
        alt="Visibility Campaigns"
        className="hidden h-8 w-auto dark:block"
      />
    </Link>
  );
}

function NavGroup({
  label,
  items,
  pathname,
  slim,
}: {
  label: string;
  items: NavItem[];
  pathname: string;
  slim?: boolean;
}) {
  return (
    <div>
      <p className={cn("mb-1.5 px-3 text-xs font-medium text-ink-500", slim && "md:sr-only")}>
        {label}
      </p>
      <div className="space-y-0.5">
        {items.map(({ href, label: text, icon: Icon, prefix, also }) => {
          const active =
            pathname === href ||
            (Boolean(prefix) && pathname.startsWith(`${href}/`)) ||
            Boolean(also?.some((path) => pathname === path || pathname.startsWith(`${path}/`)));

          return (
            <Link
              key={href}
              href={href}
              title={slim ? text : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors",
                slim && "md:justify-center md:px-0",
                active
                  ? "bg-ink-100 font-semibold text-ink-950"
                  : "font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900"
              )}
            >
              <Icon
                weight={active ? "fill" : "regular"}
                className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  active ? "text-ink-950" : "text-ink-400 group-hover:text-ink-600"
                )}
                aria-hidden="true"
              />
              <span className={cn(slim && "md:sr-only")}>{text}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
