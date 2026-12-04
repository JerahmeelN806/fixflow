import { useEffect, useRef } from "react";
import type { RefObject } from "react";

export function useWorkspaceEntrance(
  root: RefObject<HTMLDivElement | null>,
  startingView: string,
) {
  const initialView = useRef(startingView);
  useEffect(() => {
    const element = root.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (!element || reduced.matches) return;
    let cancelled = false;
    let revert: (() => void) | undefined;
    const stop = () => {
      if (reduced.matches) revert?.();
    };
    reduced.addEventListener("change", stop);
    void import("gsap")
      .then(({ gsap }) => {
        if (cancelled || reduced.matches) return;
        const context = gsap.context(() => {
          const timeline = gsap.timeline({
            defaults: {
              ease: "power3.out",
              clearProps: "opacity,transform,filter",
            },
          });
          timeline.from(
            "[data-entrance-shell]",
            { opacity: 0.72, duration: 0.28 },
            0,
          );
          const links = element.querySelectorAll(
            ".workspace-sidebar .workspace-nav a",
          );
          if (links.length && !matchMedia("(max-width: 900px)").matches)
            timeline.from(
              links,
              { opacity: 0.52, x: -8, duration: 0.32, stagger: 0.035 },
              0.06,
            );
          if (
            initialView.current !== "overview" ||
            element.dataset.view !== "overview"
          )
            return;
          timeline.from(
            "[data-entrance-title]",
            { opacity: 0.48, filter: "blur(5px)", y: 9, duration: 0.48 },
            0.12,
          );
          timeline.from(
            "[data-entrance-summary]",
            { opacity: 0.38, y: 14, scale: 0.98, duration: 0.5 },
            0.17,
          );
          timeline.from(
            ".workspace-metric",
            { opacity: 0.53, y: 11, duration: 0.38, stagger: 0.055 },
            0.24,
          );
          timeline.from(
            ".workspace-overview-grid > section",
            { opacity: 0.6, y: 9, duration: 0.42, stagger: 0.055 },
            0.34,
          );
          timeline.from(
            ".workspace-recent",
            { opacity: 0.6, y: 8, duration: 0.4 },
            0.43,
          );
        }, element);
        revert = () => context.revert();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      revert?.();
      reduced.removeEventListener("change", stop);
    };
  }, [root]);
}
