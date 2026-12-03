import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import AppShell from "@/components/AppShell";
import { brandFonts } from "@/lib/fonts";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "Partner Portal",
};

// Day and dark follow <html data-theme> (the profile's Theme switch).
// vc-app remaps the prototype's light palette in dark mode (globals.css); brandFonts makes Outfit, Figtree
// and Plex Mono available to the screens already rebuilt (Discover, Campaigns).
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${inter.variable} ${fraunces.variable} ${brandFonts} vc-app min-h-screen bg-ink-50 font-sans text-ink-900 [font-feature-settings:"cv11","ss01"]`}
    >
      <AppShell>{children}</AppShell>
    </div>
  );
}
