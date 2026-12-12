import { useEffect, useState } from "react";

/**
 * True once `active` has stayed true for `delay` ms. For loaders that should only show up
 * when a request is actually slow: a fast one never flashes a spinner.
 */
export function useSlowFlag(active: boolean, delay = 400) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => setSlow(true), delay);
    return () => {
      clearTimeout(id);
      setSlow(false);
    };
  }, [active, delay]);

  return active && slow;
}
