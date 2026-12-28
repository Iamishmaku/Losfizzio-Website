"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { buildMenu, localLiveData, type LiveData } from "@/data/live";
import type { MenuCategory } from "@/data/menu";

const LiveContext = createContext<{ live: LiveData; menu: MenuCategory[] } | null>(null);

/** Passa ai componenti del sito i dati del titolare (orari, chiusure, prezzi, allergeni) letti sul server. */
export function LiveDataProvider({ live, children }: { live: LiveData; children: ReactNode }) {
  const value = useMemo(() => ({ live, menu: buildMenu(live) }), [live]);
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

const fallback = (() => {
  let cached: { live: LiveData; menu: MenuCategory[] } | null = null;
  return () => (cached ??= { live: localLiveData(), menu: buildMenu(localLiveData()) });
})();

export function useLiveData() {
  return (useContext(LiveContext) ?? fallback()).live;
}

export function useMenu() {
  return (useContext(LiveContext) ?? fallback()).menu;
}
