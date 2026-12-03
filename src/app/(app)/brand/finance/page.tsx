"use client";

import Link from "next/link";
import { Banknote, Percent, Receipt, Wallet } from "lucide-react";
import { BrandEmpty, BrandError, BrandHeader, BrandLoading, Panel, PhasePill, Tile, TileGrid } from "@/components/brand/BrandParts";
import { useBrandData } from "@/lib/brandData";
import { campaignBudget, formatDate } from "@/components/campaigns/campaign-utils";
import { formatNaira } from "@/components/ui";

// Brand Finance (decided 2026-12-03): every payment, split the way checkout
// shows it (CLAUDE.md, D6): Budget · Fee · You paid. Older campaigns (before
// pricing version 2) only stored the amount paid, so their fee shows as "—".

function downloadCsv(rows: string[][], name: string) {
  const text = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function BrandFinancePage() {
  const { data, error, loading, reload } = useBrandData();

  if (loading) return <BrandLoading />;
  if (error || !data) return <BrandError message={error ?? "Please sign in again."} onRetry={reload} />;

  const payments = data.campaigns.filter((c) => Number(c.amount_paid) > 0);
  const paid = payments.reduce((s, c) => s + Number(c.amount_paid), 0);
  const budget = payments.reduce((s, c) => s + campaignBudget(c), 0);
  const fees = payments.reduce((s, c) => s + (Number(c.fee_amount) || 0), 0);

  const exportCsv = () =>
    downloadCsv(
      [
        ["Date", "Campaign", "Budget", "Fee", "Paid", "Paystack reference"],
        ...payments.map((c) => [
          c.created_at.slice(0, 10),
          c.title,
          String(campaignBudget(c)),
          c.fee_amount === null ? "" : String(c.fee_amount),
          String(c.amount_paid),
          c.payment_reference ?? "",
        ]),
      ],
      "visibility-campaigns-payments.csv"
    );

  return (
    <div>
      <BrandHeader
        title="Finance"
        description="What you've paid for your campaigns, and where it goes."
        actions={
          payments.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="press inline-flex h-11 items-center gap-2 rounded-full bg-surface px-5 text-[0.95rem] font-semibold text-ink ring-1 ring-line hover:bg-page"
            >
              Download CSV
            </button>
          )
        }
      />

      {payments.length === 0 ? (
        <BrandEmpty title="No payments yet" body="When you pay for a campaign, the receipt and its breakdown appear here." />
      ) : (
        <div className="space-y-6">
          <TileGrid>
            <Tile label="Total paid" value={formatNaira(paid)} icon={Wallet} />
            <Tile label="Creator budget" value={formatNaira(budget)} hint="What creators can earn" icon={Banknote} />
            <Tile label="Fees" value={formatNaira(fees)} hint="Shown at checkout" icon={Percent} />
            <Tile label="Paid campaigns" value={payments.length} icon={Receipt} />
          </TileGrid>

          <Panel title="Payments">
            <div className="-mx-5 overflow-x-auto sm:-mx-6">
              <table className="w-full min-w-[40rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="px-5 pb-2 font-medium sm:px-6">Date</th>
                    <th className="px-3 pb-2 font-medium">Campaign</th>
                    <th className="px-3 pb-2 text-right font-medium">Budget</th>
                    <th className="px-3 pb-2 text-right font-medium">Fee</th>
                    <th className="px-3 pb-2 text-right font-medium">You paid</th>
                    <th className="px-5 pb-2 font-medium sm:px-6">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {payments.map((c) => (
                    <tr key={c.id}>
                      <td className="px-5 py-3 whitespace-nowrap text-muted sm:px-6">{formatDate(c.created_at.slice(0, 10))}</td>
                      <td className="max-w-[14rem] px-3 py-3">
                        <div className="flex items-center gap-2">
                          <Link href={`/order/${c.id}`} className="truncate font-medium text-ink hover:underline">
                            {c.title}
                          </Link>
                          <PhasePill task={c} />
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums">{formatNaira(campaignBudget(c))}</td>
                      <td className="px-3 py-3 text-right font-mono text-muted tabular-nums">
                        {c.fee_amount === null ? "—" : formatNaira(c.fee_amount)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-medium tabular-nums">{formatNaira(c.amount_paid)}</td>
                      <td className="max-w-[10rem] truncate px-5 py-3 font-mono text-xs text-muted sm:px-6" title={c.payment_reference ?? undefined}>
                        {c.payment_reference ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="How your money is used">
            <ul className="space-y-2 text-sm text-muted">
              <li>Your budget is held for creators and paid out only for approved posts and verified views.</li>
              <li>The fee is added on top of your budget and covers running the campaign, including payment charges.</li>
              <li>Budget a campaign doesn&apos;t use becomes credit for your next campaign, or a refund on request.</li>
            </ul>
          </Panel>
        </div>
      )}
    </div>
  );
}
