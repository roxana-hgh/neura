import { useEffect } from "react";

/** The page's one reveal. Gated by the `js` class, so nothing is hidden when scripts don't run. */
export function useMotionSetup() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );
    document.querySelectorAll(".reveal, .threads").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}
