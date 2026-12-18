"use client";

import { useSyncExternalStore } from "react";

/**
 * PREVIEW ONLY: lets the client compare design options on any page.
 * Remove this component (and the unchosen themes in globals.css) after approval.
 */
const options = [
  { id: "minimal", letter: "A", label: "Minimal" },
  { id: "editorial", letter: "B", label: "Editorial" },
  { id: "coastal", letter: "C", label: "Coastal Night" },
  { id: "funky", letter: "D", label: "Funky" },
] as const;

type ThemeId = (typeof options)[number]["id"];

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const getTheme = (): ThemeId =>
  (document.documentElement.dataset.theme as ThemeId | undefined) ?? "minimal";

function setTheme(id: ThemeId) {
  if (id === "minimal") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = id;
  try {
    localStorage.setItem("pk-design", id);
  } catch {}
  listeners.forEach((cb) => cb());
}

export function DesignSwitcher() {
  const current = useSyncExternalStore(subscribe, getTheme, () => "minimal" as ThemeId);

  return (
    <div
      role="group"
      aria-label="Design option (preview)"
      className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit items-center gap-1 rounded-full border border-neutral-300 bg-white/95 p-1 text-neutral-900 shadow-lg backdrop-blur"
    >
      <span className="hidden px-3 text-xs text-neutral-600 sm:inline">Design</span>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={current === o.id}
          onClick={() => setTheme(o.id)}
          className="h-9 rounded-full px-3 text-sm font-medium text-neutral-700 hover:text-neutral-950 aria-pressed:bg-neutral-900 aria-pressed:text-white"
        >
          {o.letter}
          <span className="hidden sm:inline">: {o.label}</span>
        </button>
      ))}
    </div>
  );
}
