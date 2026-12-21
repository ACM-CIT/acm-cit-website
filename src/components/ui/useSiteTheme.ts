"use client";

import { useSyncExternalStore } from "react";

export type SiteTheme = "light" | "dark";

const THEME_KEY = "acm-cit-theme";
const THEME_EVENT = "acm-cit-theme-change";

function subscribeSiteTheme(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY || event.key === null) onChange();
  };
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    observer.disconnect();
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getThemeSnapshot(): SiteTheme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): SiteTheme {
  return "light";
}

/** Reactive read-only subscription to the document's active light/dark theme. */
export function useSiteTheme(): SiteTheme {
  return useSyncExternalStore(subscribeSiteTheme, getThemeSnapshot, getServerThemeSnapshot);
}
