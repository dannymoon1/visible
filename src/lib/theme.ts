"use client";

import { useSyncExternalStore } from "react";

// Day / dark theme. The theme lives on <html data-theme>, set before first
// paint by the script in app/layout.tsx from "vc-theme" in localStorage (or
// the phone's setting when nothing is saved). Same key as the site's
// ThemeToggle, so the choice carries between the website and the app.

export type Theme = "light" | "dark";

const KEY = "vc-theme";

function read(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => "light");
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private mode or blocked storage: the switch still works for this visit
  }
}
