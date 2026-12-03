"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, Send, TrendingUp } from "lucide-react";
import {
  Bar,
  BrandEmpty,
  BrandError,
  BrandHeader,
  BrandLoading,
  Panel,
  Tile,
  TileGrid,
} from "@/components/brand/BrandParts";
import {
  compactCount,
  formatCount,
  isApproved,
  isPosted,
  isTakingPart,
  platformOf,
  totalsFor,
  useBrandData,
} from "@/lib/brandData";
import { DAY_MS } from "@/components/campaigns/campaign-utils";
import { cn } from "@/lib/cn";

// Brand Analytics (decided 2026-12-03): what the campaigns produced, from real
// records only: posts, approvals and verified views (entered by our team from
// each post's insights). Clicks and WhatsApp chats come later, with tracked
// links for each creator (CLAUDE.md → How customers reach you).

const DAYS = 14;

export default function BrandAnalyticsPage() {
  const { data, error, loading, reload } = useBrandData();
  const [campaignId, setCampaignId] = useState("all");

  const view = useMemo(() => {
    if (!data) return null;
    const campaigns = campaignId === "all" ? data.campaigns : data.campaigns.filter((c) => c.id === campaignId);
    const ids = new Set(campaigns.map((c) => c.id));
    const rows = data.rows.filter((r) => ids.has(r.task_id));
    const byId = new Map(data.campaigns.map((c) => [c.id, c]));
    const totals = totalsFor(campaigns, rows);

    // Views (or approved posts, before views are in) by platform
    const platforms = new Map<string, { posts: number; views: number }>();
    rows.filter(isApproved).forEach((r) => {
      const key = platformOf(r, byId.get(r.task_id));
      const entry = platforms.get(key) ?? { posts: 0, views: 0 };
      entry.posts += 1;
      entry.views += Number(r.verified_views) || 0;
      platforms.set(key, entry);
    });

    // Posts per day, last 14 days
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Array.from({ length: DAYS }, (_, i) => {
      const start = today.getTime() - (DAYS - 1 - i) * DAY_MS;
      return { start, count: 0 };
    });
    const firstDay = today.getTime() - (DAYS - 1) * DAY_MS;
    rows.filter(isPosted).forEach((r) => {
      if (!r.submitted_at) return;
      const day = days[Math.floor((new Date(r.submitted_at).getTime() - firstDay) / DAY_MS)];
      if (day) day.count += 1;
    });

    const perCampaign = campaigns.map((c) => {
      const people = rows.filter((r) => r.task_id === c.id);
      const approved = people.filter(isApproved);
      return {
        task: c,
        creators: people.filter(isTakingPart).length,
        posts: people.filter(isPosted).length,
        approved: approved.length,
        views: approved.reduce((sum, r) => sum + (Number(r.verified_views) || 0), 0),
      };
    });

    return { firstDay, totals, platforms: [...platforms.entries()].sort((a, b) => b[1].views - a[1].views || b[1].posts - a[1].posts), days, perCampaign };
  }, [data, campaignId]);

  if (loading) return <BrandLoading />;
  if (error || !data || !view) return <BrandError message={error ?? "Please sign in again."} onRetry={reload} />;

  if (data.campaigns.length === 0) {
    return (
      <div>
        <BrandHeader title="Analytics" />
        <BrandEmpty title="No results yet" body="Once your first campaign is live, posts, approvals and verified views show up here." />
      </div>
    );
  }

  const { firstDay, totals, platforms, days, perCampaign } = view;
  const approvalRate = totals.approved + totals.rejected > 0 ? Math.round((totals.approved / (totals.approved + totals.rejected)) * 100) : null;
  const avgViews = totals.approved > 0 ? Math.round(totals.views / totals.approved) : 0;
  const maxPlatform = Math.max(0, ...platforms.map(([, v]) => (data.hasViews ? v.views : v.posts)));
  const maxDay = Math.max(1, ...days.map((d) => d.count));

  return (
    <div>
      <BrandHeader
        title="Analytics"
        description="Posts, approvals and verified views from your campaigns."
        actions={
          <label className="flex items-center gap-2 text-sm text-muted">
            <span className="sr-only">Campaign</span>
            <select
              value={campaignId}
              onChange={(e) => setCampaignId(e.target.value)}
              className="h-11 max-w-[16rem] rounded-full bg-surface px-4 text-sm text-ink ring-1 ring-line focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none"
            >
              <option value="all">All campaigns</option>
              {data.campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <div className="space-y-6">
        <TileGrid>
          <Tile label="Posts" value={compactCount(totals.posts)} hint={`${totals.pending} waiting for review`} icon={Send} />
          <Tile
            label="Approved"
            value={compactCount(totals.approved)}
            hint={approvalRate === null ? "None reviewed yet" : `${approvalRate}% of reviewed posts`}
            icon={CheckCircle2}
          />
          <Tile label="Verified views" value={data.hasViews ? compactCount(totals.views) : "—"} hint="On approved posts" icon={Eye} />
          <Tile label="Views per post" value={data.hasViews && totals.approved ? compactCount(avgViews) : "—"} hint="Average, approved posts" icon={TrendingUp} />
        </TileGrid>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title={data.hasViews ? "Views by platform" : "Approved posts by platform"}>
            {platforms.length === 0 ? (
              <p className="text-sm text-muted">Approved posts are counted here by platform.</p>
            ) : (
              <div className="space-y-4">
                {platforms.map(([name, v]) => (
                  <Bar
                    key={name}
                    label={name}
                    value={data.hasViews ? v.views : v.posts}
                    max={maxPlatform}
                    display={data.hasViews ? `${formatCount(v.views)} views · ${v.posts} posts` : `${v.posts} posts`}
                  />
                ))}
              </div>
            )}
          </Panel>

          <Panel title={`Posts, last ${DAYS} days`}>
            {!data.hasViews ? (
              <p className="text-sm text-muted">Post dates show here once your account is fully set up.</p>
            ) : (
              <div>
                <div className="flex h-36 items-end gap-1.5" role="img" aria-label={`Posts per day over the last ${DAYS} days`}>
                  {days.map((d, i) => (
                    <div key={d.start} className="flex h-full flex-1 flex-col justify-end" title={`${new Date(d.start).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}: ${d.count} posts`}>
                      <div
                        className={cn("w-full rounded-t-md", d.count ? "bg-signal" : "bg-line", i === DAYS - 1 && "opacity-90")}
                        style={{ height: d.count ? `${Math.max(8, (d.count / maxDay) * 100)}%` : "3px" }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-xs text-muted">
                  <span>{new Date(firstDay).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}</span>
                  <span>Today</span>
                </div>
              </div>
            )}
          </Panel>
        </div>

        <Panel title="By campaign">
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="px-5 pb-2 font-medium sm:px-6">Campaign</th>
                  <th className="px-3 pb-2 text-right font-medium">Creators</th>
                  <th className="px-3 pb-2 text-right font-medium">Posts</th>
                  <th className="px-3 pb-2 text-right font-medium">Approved</th>
                  <th className="px-5 pb-2 text-right font-medium sm:px-6">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {perCampaign.map((c) => (
                  <tr key={c.task.id}>
                    <td className="max-w-[16rem] truncate px-5 py-3 sm:px-6">
                      <Link href={`/order/${c.task.id}`} className="font-medium text-ink hover:underline">
                        {c.task.title}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{c.creators}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{c.posts}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{c.approved}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums sm:px-6">{data.hasViews ? formatCount(c.views) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <p className="text-xs text-muted">
          Views are checked by our team from each post&apos;s insights before they count. Clicks and WhatsApp chats will be added when each creator gets a tracked link to your business.
        </p>
      </div>
    </div>
  );
}
