"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, ExternalLink, Search } from "lucide-react";
import { BrandEmpty, BrandError, BrandHeader, BrandLoading, Panel } from "@/components/brand/BrandParts";
import { Segmented } from "@/components/ui/AppParts";
import { formatCount, isApproved, isPosted, isTakingPart, useBrandData, type BrandRow } from "@/lib/brandData";

// Brand Creators (decided 2026-12-03): everyone who joined or posted for the
// brand's campaigns, with what they did. Creators manage their own profiles;
// removing someone from a campaign stays on that campaign's page.

type Creator = {
  id: string;
  username: string;
  verified: boolean;
  city: string | null;
  campaigns: Set<string>;
  posts: number;
  approved: number;
  views: number;
  standby: number;
  latestPost: BrandRow | null;
};

type FilterKey = "all" | "verified" | "posted";

export default function BrandCreatorsPage() {
  const { data, error, loading, reload } = useBrandData();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  const creators = useMemo(() => {
    const map = new Map<string, Creator>();
    (data?.rows ?? []).forEach((r) => {
      const c =
        map.get(r.user_id) ??
        ({
          id: r.user_id,
          username: r.username || "creator",
          verified: r.is_verified_creator,
          city: r.city,
          campaigns: new Set<string>(),
          posts: 0,
          approved: 0,
          views: 0,
          standby: 0,
          latestPost: null,
        } satisfies Creator);
      if (isTakingPart(r)) c.campaigns.add(r.task_id);
      if (r.participant_status === "standby") c.standby += 1;
      if (isPosted(r)) {
        c.posts += 1;
        if (!c.latestPost || (r.submitted_at ?? "") > (c.latestPost.submitted_at ?? "")) c.latestPost = r;
      }
      if (isApproved(r)) {
        c.approved += 1;
        c.views += Number(r.verified_views) || 0;
      }
      map.set(r.user_id, c);
    });
    return [...map.values()].sort((a, b) => b.views - a.views || b.approved - a.approved || b.posts - a.posts);
  }, [data]);

  if (loading) return <BrandLoading />;
  if (error || !data) return <BrandError message={error ?? "Please sign in again."} onRetry={reload} />;

  const q = query.trim().toLowerCase().replace(/^@/, "");
  const shown = creators.filter(
    (c) =>
      (filter === "all" || (filter === "verified" ? c.verified : c.posts > 0)) &&
      (!q || c.username.toLowerCase().includes(q) || (c.city ?? "").toLowerCase().includes(q))
  );

  return (
    <div>
      <BrandHeader title="Creators" description="Creators who joined or posted for your campaigns." />

      {creators.length === 0 ? (
        <BrandEmpty
          title="No creators yet"
          body="When creators join your campaigns, they're listed here with their posts and views."
          action={data.campaigns.length ? null : undefined}
        />
      ) : (
        <Panel>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative block w-full sm:max-w-xs">
              <span className="sr-only">Search creators</span>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by handle or city"
                className="h-11 w-full rounded-full bg-page pr-4 pl-10 text-sm text-ink ring-1 ring-line placeholder:text-muted focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none"
              />
            </label>
            <Segmented<FilterKey>
              label="Show"
              value={filter}
              onChange={setFilter}
              options={[
                { key: "all", label: `All ${creators.length}` },
                { key: "verified", label: "Verified" },
                { key: "posted", label: "Posted" },
              ]}
            />
          </div>

          {shown.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No creators match.</p>
          ) : (
            <ul className="-mb-2 divide-y divide-line">
              {shown.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-page font-heading text-sm font-semibold text-ink ring-1 ring-line">
                    {c.username.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 font-medium text-ink">
                      <span className="truncate">@{c.username}</span>
                      {c.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-verified" aria-label="Verified creator" />}
                    </p>
                    <p className="text-xs text-muted">
                      {[c.city, `${c.campaigns.size} ${c.campaigns.size === 1 ? "campaign" : "campaigns"}`, c.standby ? `${c.standby} on standby` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <dl className="flex gap-5 text-right text-xs text-muted">
                    <div>
                      <dt>Posts</dt>
                      <dd className="font-mono text-sm text-ink tabular-nums">{c.posts}</dd>
                    </div>
                    <div>
                      <dt>Approved</dt>
                      <dd className="font-mono text-sm text-ink tabular-nums">{c.approved}</dd>
                    </div>
                    <div>
                      <dt>Views</dt>
                      <dd className="font-mono text-sm text-ink tabular-nums">{data.hasViews ? formatCount(c.views) : "—"}</dd>
                    </div>
                  </dl>
                  {c.latestPost?.post_url ? (
                    <a
                      href={c.latestPost.post_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink ring-1 ring-line hover:bg-page"
                    >
                      Latest post
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="inline-flex h-9 items-center px-3 text-sm text-muted">No post yet</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}
