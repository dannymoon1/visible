"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ChevronRight, FileText, Loader2, Megaphone, Moon, ShieldCheck, Store, Sun, type LucideIcon } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { MODE_HOME, isBrandPath, modeFromAccountType, switchMode, useStoredMode, type AppMode } from "@/lib/appMode";
import { setTheme, useTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/cn";

// The profile's settings, in the order the founder asked for (2026-12-03):
// the creator / brand switch, Privacy and Terms, then the Day / Dark theme.
// Used in the profile window (ProfileCard) and in brand Settings.

export function PreferenceSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold tracking-[0.16em] text-muted uppercase">{title}</h3>
      {children}
    </section>
  );
}

// The side the app is showing now: what the person chose on this device,
// else the side the current page belongs to, else the account's type
export function useCurrentMode(user: User | null | undefined): AppMode {
  const stored = useStoredMode();
  const pathname = usePathname() ?? "";
  if (isBrandPath(pathname)) return "brand";
  return stored ?? modeFromAccountType(user?.user_metadata?.account_type);
}

const MODES: { key: AppMode; title: string; body: string; icon: LucideIcon }[] = [
  { key: "creator", title: "Creator", body: "Find campaigns, post and get paid", icon: Megaphone },
  { key: "brand", title: "Brand", body: "Run campaigns and see the results", icon: Store },
];

export function ProfileSwitch({ user, onSwitched }: { user: User | null | undefined; onSwitched?: () => void }) {
  const current = useCurrentMode(user);
  const router = useRouter();
  const [busy, setBusy] = useState<AppMode | null>(null);

  const choose = async (mode: AppMode) => {
    if (busy) return;
    if (mode === current) {
      onSwitched?.();
      router.push(MODE_HOME[mode]);
      return;
    }
    setBusy(mode);
    try {
      await switchMode(mode);
    } catch {
      // Saved on this device even if the account update failed
    }
    setBusy(null);
    toast.success(mode === "brand" ? "Switched to your brand profile" : "Switched to your creator profile");
    onSwitched?.();
    router.push(MODE_HOME[mode]);
  };

  return (
    <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Profile">
      {MODES.map(({ key, title, body, icon: Icon }) => {
        const on = current === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => choose(key)}
            className={cn(
              "press relative flex flex-col items-start gap-2 rounded-2xl p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none",
              on ? "bg-surface ring-2 ring-signal" : "bg-page ring-1 ring-line hover:ring-ink/30"
            )}
          >
            <span className={cn("flex h-9 w-9 items-center justify-center rounded-full", on ? "bg-signal text-on-signal" : "bg-surface text-ink ring-1 ring-line")}>
              {busy === key ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
            </span>
            <span className="font-heading text-[0.95rem] font-semibold text-ink">{title}</span>
            <span className="text-xs leading-snug text-muted">{body}</span>
            {on && (
              <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-signal text-on-signal">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                <span className="sr-only">Current profile</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

const LEGAL: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/privacy", label: "Privacy policy", icon: ShieldCheck },
  { href: "/terms/creators", label: "Terms", icon: FileText },
];

export function LegalLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl ring-1 ring-line">
      {LEGAL.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          className="flex items-center gap-3 bg-surface px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-page"
        >
          <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
          <span className="flex-1">{label}</span>
          <ChevronRight className="h-4 w-4 text-muted" aria-hidden="true" />
        </Link>
      ))}
    </div>
  );
}

const THEMES: { key: Theme; label: string; icon: LucideIcon }[] = [
  { key: "light", label: "Day", icon: Sun },
  { key: "dark", label: "Dark", icon: Moon },
];

export function ThemeSwitch() {
  const theme = useTheme();
  return (
    <div className="grid grid-cols-2 gap-1 rounded-full bg-page p-1 ring-1 ring-line" role="radiogroup" aria-label="Theme">
      {THEMES.map(({ key, label, icon: Icon }) => {
        const on = theme === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => setTheme(key)}
            className={cn(
              "press inline-flex h-10 items-center justify-center gap-2 rounded-full text-sm font-medium focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none",
              on ? "bg-surface text-ink shadow-[0_1px_2px_rgb(20_22_26/0.08)] ring-1 ring-line" : "text-muted hover:text-ink"
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}

// All three, as one block
export default function ProfilePreferences({ user, onNavigate }: { user: User | null | undefined; onNavigate?: () => void }) {
  return (
    <>
      <PreferenceSection title="Profile">
        <ProfileSwitch user={user} onSwitched={onNavigate} />
      </PreferenceSection>
      <PreferenceSection title="Privacy and terms">
        <LegalLinks onNavigate={onNavigate} />
      </PreferenceSection>
      <PreferenceSection title="Theme">
        <ThemeSwitch />
      </PreferenceSection>
    </>
  );
}
