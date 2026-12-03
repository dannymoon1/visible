"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Plus, type LucideIcon } from "lucide-react";
import { RingMark, pillButton } from "@/components/ui/AppParts";
import { StatusPill } from "@/components/campaigns/CampaignCard";
import { PHASE_LABEL, PHASE_TONE, phaseOf } from "@/lib/brandData";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/cn";

// Shared pieces for the brand dashboard pages, built on the brand tokens
// (surface, line, ink, muted, signal) so they follow day and dark mode.

export function BrandHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-heading text-[1.75rem] leading-tight font-semibold tracking-tight text-ink sm:text-[2rem]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[0.95rem] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </header>
  );
}

export function NewCampaignButton({ className }: { className?: string }) {
  return (
    <Link href="/order/new" className={pillButton("signal", className)}>
      <Plus className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
      New campaign
    </Link>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-heading text-[1.05rem] font-semibold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Tile({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="rounded-2xl bg-surface p-4 ring-1 ring-line sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-muted" aria-hidden="true" />}
      </div>
      <p className="mt-2 font-mono text-[1.6rem] leading-none font-medium text-ink tabular-nums">{value}</p>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function TileGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

export function PhasePill({ task }: { task: Task }) {
  const phase = phaseOf(task);
  return <StatusPill tone={PHASE_TONE[phase]}>{PHASE_LABEL[phase]}</StatusPill>;
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-ink hover:underline">
      {children}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  );
}

export function BrandEmpty({
  title,
  body,
  action = <NewCampaignButton />,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-surface px-6 py-12 text-center ring-1 ring-line">
      <RingMark filled={3} className="h-14 w-14" />
      <h2 className="mt-4 font-heading text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function BrandLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-9 w-48 rounded-xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-24 rounded-2xl" />
        ))}
      </div>
      <div className="skeleton h-64 rounded-2xl" />
    </div>
  );
}

export function BrandError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-2xl bg-error/10 p-5 text-sm text-error ring-1 ring-error/30">
      <p className="font-semibold">Couldn&apos;t load this page.</p>
      <p className="mt-1">{message}</p>
      <button type="button" onClick={onRetry} className={pillButton("quiet", "mt-3 h-9 text-sm")}>
        Try again
      </button>
    </div>
  );
}

// A horizontal bar for simple breakdowns (views by platform, posts by status)
export function Bar({ label, value, max, display }: { label: string; value: number; max: number; display: ReactNode }) {
  const width = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-ink">{label}</span>
        <span className="font-mono text-muted tabular-nums">{display}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-page ring-1 ring-line">
        <div className="h-full rounded-full bg-signal" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}
