"use client";

import Link from "next/link";
import { ChartLine, Eye, Megaphone, UsersRound, ChevronRight } from "lucide-react";
import {
  BrandEmpty,
  BrandError,
  BrandHeader,
  BrandLoading,
  NewCampaignButton,
  Panel,
  PhasePill,
  TextLink,
  Tile,
  TileGrid,
} from "@/components/brand/BrandParts";
import { compactCount, isApproved, isPosted, isTakingPart, phaseOf, totalsFor, useBrandData } from "@/lib/brandData";
import { CAMPAIGN_TYPE_LABEL, campaignBudget, campaignTypeOf, compactNaira, runsLabel, timeAgo } from "@/components/campaigns/campaign-utils";

// Brand Home (decided 2026-12-03): how things stand at a glance, the
// campaigns running now, and what creators did most recently.

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function BrandHomePage() {
  const { data, error, loading, reload } = useBrandData();

  if (loading) return <BrandLoading />;
  if (error || !data) return <BrandError message={error ?? "Please sign in again."} onRetry={reload} />;

  const { campaigns, rows, user, hasViews } = data;
  const name = String(user?.user_metadata?.business_name || user?.user_metadata?.first_name || "").trim();
  const totals = totalsFor(campaigns, rows);
  const running = campaigns.filter((c) => ["live", "upcoming", "review", "paused"].includes(phaseOf(c))).slice(0, 4);
  const byId = new Map(campaigns.map((c) => [c.id, c]));
  const recent = rows
    .filter((r) => r.participant_status === "joined" || isPosted(r))
    .map((r) => ({ ...r, at: r.submitted_at ?? r.joined_at }))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  return (
    <div>
      <BrandHeader
        title={`${greeting()}${name ? `, ${name}` : ""}`}
        description="Your campaigns, the creators posting for you and the views they bring."
        actions={<NewCampaignButton />}
      />

      {campaigns.length === 0 ? (
        <BrandEmpty
          title="Start your first campaign"
          body="Set a budget, write a short brief and local creators post about your business in their own words. You only pay for verified views."
        />
      ) : (
        <div className="space-y-6">
          <TileGrid>
            <Tile label="Live campaigns" value={totals.live} hint={`${totals.campaigns} in total`} icon={Megaphone} />
            <Tile label="Creators taking part" value={compactCount(totals.creators)} icon={UsersRound} />
            <Tile label="Posts approved" value={compactCount(totals.approved)} hint={`${totals.pending} waiting for review`} icon={ChartLine} />
            <Tile
              label="Verified views"
              value={hasViews ? compactCount(totals.views) : "—"}
              hint={hasViews ? "On approved posts" : "Shown once views are checked"}
              icon={Eye}
            />
          </TileGrid>

          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Panel title="Running now" action={<TextLink href="/brand/campaigns">All campaigns</TextLink>}>
              {running.length === 0 ? (
                <p className="text-sm text-muted">Nothing is running. Your finished campaigns are under Campaigns.</p>
              ) : (
                <ul className="-my-2 divide-y divide-line">
                  {running.map((task) => {
                    const people = rows.filter((r) => r.task_id === task.id);
                    const joined = people.filter(isTakingPart).length;
                    const approved = people.filter(isApproved).length;
                    return (
                      <li key={task.id}>
                        <Link href={`/order/${task.id}`} className="group flex items-center gap-3 py-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-medium text-ink group-hover:underline">{task.title}</p>
                              <PhasePill task={task} />
                            </div>
                            <p className="mt-0.5 text-xs text-muted">
                              {CAMPAIGN_TYPE_LABEL[campaignTypeOf(task)]} · {compactNaira(campaignBudget(task))} budget · {runsLabel(task)}
                            </p>
                          </div>
                          <div className="hidden text-right text-xs text-muted sm:block">
                            <p>
                              <span className="font-mono text-sm text-ink tabular-nums">{joined}</span>
                              {task.max_participants ? ` of ${task.max_participants}` : ""} creators
                            </p>
                            <p>{approved} approved</p>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="Latest from creators" action={<TextLink href="/brand/creators">Creators</TextLink>}>
              {recent.length === 0 ? (
                <p className="text-sm text-muted">When creators join or post, you&apos;ll see it here.</p>
              ) : (
                <ul className="space-y-3">
                  {recent.map((r) => (
                    <li key={`${r.task_id}:${r.user_id}`} className="flex items-start gap-3 text-sm">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-page font-heading text-xs font-semibold text-ink ring-1 ring-line">
                        {(r.username || "?").charAt(0).toUpperCase()}
                      </span>
                      <p className="min-w-0 flex-1 text-muted">
                        <span className="font-medium text-ink">@{r.username || "creator"}</span>{" "}
                        {isPosted(r) ? (isApproved(r) ? "had a post approved on" : "posted for") : "joined"}{" "}
                        <span className="text-ink">{byId.get(r.task_id)?.title ?? "a campaign"}</span>
                        <span className="block text-xs">{timeAgo(r.at) === "now" ? "Just now" : `${timeAgo(r.at)} ago`}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
