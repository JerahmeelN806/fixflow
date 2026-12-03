import { useEffect } from "react";
import type { RefObject } from "react";

export function useLandingMotion(page: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = page.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const scope: HTMLDivElement = root;

    let disposed = false;
    let revert: (() => void) | undefined;

    async function setup() {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (disposed) return;

      gsap.registerPlugin(ScrollTrigger);
      const context = gsap.context(() => {
        gsap.from(".ff-nav", {
          opacity: 0.45,
          y: -10,
          duration: 0.55,
          ease: "power2.out",
        });
        gsap.from("[data-ff-hero]", {
          opacity: 0.24,
          y: 20,
          duration: 0.7,
          stagger: 0.085,
          delay: 0.08,
          ease: "power3.out",
        });
        gsap.from("[data-ff-underline]", {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 0.75,
          delay: 0.58,
          ease: "power3.out",
        });
        gsap.from("[data-ff-dashboard]", {
          opacity: 0.2,
          y: 42,
          duration: 0.9,
          delay: 0.36,
          ease: "power3.out",
        });

        scope
          .querySelectorAll<HTMLElement>("[data-ff-reveal]")
          .forEach((element) => {
            const cards = Array.from(element.parentElement?.children ?? []);
            const delay = element.matches(".ff-feature-card")
              ? cards.indexOf(element) * 0.09
              : 0;
            gsap.from(element, {
              opacity: 0,
              y: 24,
              duration: 0.72,
              delay,
              ease: "power3.out",
              scrollTrigger: {
                trigger: element,
                start: "top 88%",
                once: true,
              },
            });
          });

        const chart = scope.querySelector<SVGPathElement>("[data-ff-chart]");
        if (chart) {
          gsap.fromTo(
            chart,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              clearProps: "strokeDasharray,strokeDashoffset",
              duration: 1.35,
              delay: 0.35,
              ease: "power2.out",
              scrollTrigger: { trigger: chart, start: "top 92%", once: true },
            },
          );
        }

        const dashboard = scope.querySelector("[data-ff-dashboard]");
        if (dashboard) {
          gsap.from("[data-ff-stat]", {
            opacity: 0,
            y: 10,
            duration: 0.45,
            stagger: 0.07,
            delay: 0.65,
            ease: "power2.out",
            scrollTrigger: { trigger: dashboard, start: "top 90%", once: true },
          });
          gsap.from("[data-ff-row]", {
            opacity: 0,
            y: 7,
            duration: 0.38,
            stagger: 0.065,
            delay: 0.78,
            ease: "power2.out",
            scrollTrigger: { trigger: dashboard, start: "top 90%", once: true },
          });
        }

        scope
          .querySelectorAll<HTMLElement>("[data-ff-count]")
          .forEach((element) => {
            const target = Number(element.dataset.ffCount);
            if (!Number.isFinite(target)) return;
            const counter = { value: 0 };
            gsap.to(counter, {
              value: target,
              duration: 1,
              delay: 0.72,
              ease: "power2.out",
              snap: { value: 1 },
              onUpdate: () => {
                element.textContent = Math.round(counter.value).toString();
              },
              scrollTrigger: {
                trigger: dashboard ?? element,
                start: "top 90%",
                once: true,
              },
            });
          });
      }, scope);

      revert = () => context.revert();
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }

    void setup().catch(() => {
      // The page remains fully usable without enhancement if motion fails to load.
    });

    return () => {
      disposed = true;
      revert?.();
    };
  }, [page]);
}
