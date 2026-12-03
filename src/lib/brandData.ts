"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Task } from "@/lib/types";
import { campaignBudget, todayISO } from "@/components/campaigns/campaign-utils";
import { taskPlatforms } from "@/lib/taskPlatforms";

// Everything the brand dashboard (/brand) shows, for the signed-in brand's
// own campaigns: the campaigns, and one row per creator per campaign with
// their post (brand_activity(), migration 20261203000000_brand_activity.sql).
// Before that migration is applied, creators come from
// get_campaign_participants() instead, without views, platform or city.

export type BrandRow = {
  task_id: string;
  user_id: string;
  username: string | null;
  is_verified_creator: boolean;
  city: string | null;
  participant_status: string;
  joined_at: string;
  submission_id: string | null;
  submission_status: string | null;
  post_url: string | null;
  post_platform: string | null;
  verified_views: number | null;
  submitted_at: string | null;
  verified_at: string | null;
};

export type BrandData = {
  user: User | null;
  campaigns: Task[];
  rows: BrandRow[];
  // false until the brand_activity migration is applied
  hasViews: boolean;
};

async function loadBrandData(): Promise<BrandData> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, campaigns: [], rows: [], hasViews: false };

  const { data: tasks, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("created_by", user.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const campaigns = tasks ?? [];

  const activity = await supabase.rpc("brand_activity");
  if (!activity.error) {
    return { user, campaigns, rows: (activity.data ?? []) as BrandRow[], hasViews: true };
  }

  // Older database: ask campaign by campaign
  const perCampaign = await Promise.all(
    campaigns.map(async (task) => {
      const { data } = await supabase.rpc("get_campaign_participants", { p_task_id: task.id });
      return (data ?? []).map(
        (p): BrandRow => ({
          task_id: task.id,
          user_id: p.user_id,
          username: p.username,
          is_verified_creator: p.is_verified_creator,
          city: null,
          participant_status: p.status,
          joined_at: p.joined_at,
          submission_id: p.submission_status ? `${task.id}:${p.user_id}` : null,
          submission_status: p.submission_status,
          post_url: p.post_url,
          post_platform: null,
          verified_views: null,
          submitted_at: null,
          verified_at: null,
        })
      );
    })
  );
  return { user, campaigns, rows: perCampaign.flat(), hasViews: false };
}

export function useBrandData() {
  const [data, setData] = useState<BrandData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await loadBrandData());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your campaigns.");
    }
  }, []);

  useEffect(() => {
    let live = true;
    loadBrandData()
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e instanceof Error ? e.message : "Couldn't load your campaigns."));
    return () => {
      live = false;
    };
  }, []);

  return { data, error, loading: !data && !error, reload };
}

// ---------------------------------------------------------------
// Working out the numbers
// ---------------------------------------------------------------

export type Phase = "live" | "upcoming" | "ended" | "review" | "paused" | "stopped";

export const PHASE_LABEL: Record<Phase, string> = {
  live: "Live",
  upcoming: "Starts soon",
  ended: "Ended",
  review: "In review",
  paused: "Paused",
  stopped: "Stopped",
};

export const PHASE_TONE: Record<Phase, "verified" | "warning" | "muted" | "error"> = {
  live: "verified",
  upcoming: "warning",
  ended: "muted",
  review: "warning",
  paused: "warning",
  stopped: "error",
};

export function phaseOf(task: Task, today = todayISO()): Phase {
  switch (task.status) {
    case "pending_review":
      return "review";
    case "suspended":
      return "paused";
    case "rejected":
    case "removed":
      return "stopped";
    case "completed":
      return "ended";
  }
  if (task.end_date && task.end_date < today) return "ended";
  if (task.start_date && task.start_date > today) return "upcoming";
  return "live";
}

const POSTED = new Set(["pending", "approved", "paid"]);
const APPROVED = new Set(["approved", "paid"]);

export function isPosted(row: BrandRow) {
  return Boolean(row.submission_status && POSTED.has(row.submission_status));
}

export function isApproved(row: BrandRow) {
  return Boolean(row.submission_status && APPROVED.has(row.submission_status));
}

// Creators who took part (joined, or left after posting); standby and removed don't count
export function isTakingPart(row: BrandRow) {
  return row.participant_status === "joined" || isPosted(row);
}

export type Totals = {
  campaigns: number;
  live: number;
  creators: number;
  posts: number;
  approved: number;
  pending: number;
  rejected: number;
  views: number;
  budget: number;
  fees: number;
  paid: number;
};

export function totalsFor(campaigns: Task[], rows: BrandRow[]): Totals {
  const ids = new Set(campaigns.map((c) => c.id));
  const mine = rows.filter((r) => ids.has(r.task_id));
  return {
    campaigns: campaigns.length,
    live: campaigns.filter((c) => phaseOf(c) === "live").length,
    creators: new Set(mine.filter(isTakingPart).map((r) => r.user_id)).size,
    posts: mine.filter(isPosted).length,
    approved: mine.filter(isApproved).length,
    pending: mine.filter((r) => r.submission_status === "pending").length,
    rejected: mine.filter((r) => r.submission_status === "rejected").length,
    views: mine.reduce((sum, r) => sum + (isApproved(r) ? Number(r.verified_views) || 0 : 0), 0),
    budget: campaigns.reduce((sum, c) => sum + campaignBudget(c), 0),
    fees: campaigns.reduce((sum, c) => sum + (Number(c.fee_amount) || 0), 0),
    paid: campaigns.reduce((sum, c) => sum + (Number(c.amount_paid) || 0), 0),
  };
}

// Where posts went: the platform the creator posted on, else the campaign's first
export function platformOf(row: BrandRow, task: Task | undefined): string {
  return row.post_platform || (task ? taskPlatforms(task)[0] : "") || "Other";
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-NG");
}

export function compactCount(n: number): string {
  if (n < 10000) return n.toLocaleString("en-NG");
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
