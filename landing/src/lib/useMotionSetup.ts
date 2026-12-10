import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Smooth scrolling (Lenis) and the page's one reveal. Both stay off under reduced motion;
 * the reveal is gated by the `js` class, so nothing is hidden when scripts don't run.
 */
export function useMotionSetup() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

    if (reduce) return () => io.disconnect();

    const lenis = new Lenis({ duration: 1.1, anchors: { offset: -72 }, autoRaf: true });
    return () => {
      io.disconnect();
      lenis.destroy();
    };
  }, []);
}
