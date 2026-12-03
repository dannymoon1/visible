"use client";

import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

// Which side of the app someone is using: the creator side (Discover,
// Campaigns, Earnings) or the brand side (/brand: Home, Campaigns, Analytics,
// Creators, Finance, Settings). One account can be both; the switch is on the
// profile and in brand Settings (decided 2026-12-03).
//
// The choice is remembered on this device (localStorage) and saved to the
// account as `account_type` ("creator" | "business"), the field onboarding
// already writes, so sign-in on another phone opens the same side.

export type AppMode = "creator" | "brand";

const KEY = "vc-mode";
const listeners = new Set<() => void>();
let memoryMode: AppMode | null = null;

export const MODE_HOME: Record<AppMode, string> = { creator: "/dashboard", brand: "/brand" };

// Brand pages, and the campaign builder and manage pages they open
export function isBrandPath(pathname: string): boolean {
  return pathname === "/brand" || pathname.startsWith("/brand/") || pathname === "/order" || pathname.startsWith("/order/");
}

function read(): AppMode | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === "brand" || value === "creator" ? value : memoryMode;
  } catch {
    return memoryMode;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function rememberMode(mode: AppMode) {
  memoryMode = mode;
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // Storage blocked: the choice lasts until the next reload
  }
  listeners.forEach((listener) => listener());
}

// Remembers the side here and on the account. The account save is best
// effort: the switch still works on this device if it fails.
export async function switchMode(mode: AppMode) {
  rememberMode(mode);
  await supabase.auth.updateUser({ data: { account_type: mode === "brand" ? "business" : "creator" } });
}

// The side the person last chose on this device, or null before they choose
export function useStoredMode(): AppMode | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function modeFromAccountType(accountType: unknown): AppMode {
  return accountType === "business" ? "brand" : "creator";
}
