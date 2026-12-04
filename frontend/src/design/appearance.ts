import { useSyncExternalStore } from "react";

export type Appearance = "light" | "dark" | "system";
const storageKey = "fixflow.appearance";
const media = window.matchMedia("(prefers-color-scheme: dark)");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const listeners = new Set<() => void>();
let transition: ViewTransition | undefined;
let revision = 0;
let fallbackTimer: number | undefined;

function normalize(value: string | null): Appearance {
  return value === "light" || value === "dark" ? value : "system";
}

function storedAppearance() {
  try {
    return normalize(localStorage.getItem(storageKey));
  } catch {
    return "system";
  }
}

let appearance = storedAppearance();
let requestedAppearance = appearance;

function applyTheme(mode: Appearance) {
  const dark = mode === "dark" || (mode === "system" && media.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document
    .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? "#15131d" : "#faf9fc");
}

function update(next: Appearance) {
  appearance = next;
  applyTheme(next);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAppearance() {
  return useSyncExternalStore(subscribe, () => appearance);
}

export function setAppearance(next: Appearance) {
  if (next === requestedAppearance) return;
  requestedAppearance = next;
  const request = ++revision;
  try {
    localStorage.setItem(storageKey, next);
  } catch {}
  const root = document.documentElement;
  const effective =
    next === "system" ? (media.matches ? "dark" : "light") : next;
  const changesTheme = effective !== root.dataset.theme;
  if (fallbackTimer !== undefined) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = undefined;
  }
  delete root.dataset.themeFallback;
  transition?.skipTransition();
  if (
    changesTheme &&
    document.startViewTransition &&
    !reduced.matches &&
    !document.querySelector("dialog[open]")
  ) {
    const current = document.startViewTransition(() => {
      if (request === revision) update(next);
    });
    transition = current;
    void current.finished
      .catch(() => {})
      .finally(() => {
        if (transition === current) transition = undefined;
      });
  } else {
    update(next);
    if (changesTheme && !reduced.matches) {
      root.dataset.themeFallback = "";
      fallbackTimer = window.setTimeout(() => {
        delete root.dataset.themeFallback;
        fallbackTimer = undefined;
      }, 220);
    }
  }
}

applyTheme(appearance);
media.addEventListener("change", () => {
  if (appearance === "system") applyTheme(appearance);
});
window.addEventListener("storage", (event) => {
  if (event.key === storageKey || event.key === null) {
    revision++;
    transition?.skipTransition();
    requestedAppearance = storedAppearance();
    update(requestedAppearance);
  }
});
