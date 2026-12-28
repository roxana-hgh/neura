import { useEffect, useRef } from "react";
import type { MotionValue } from "motion/react";

/** Where the rendered threads gather into the band, as a fraction of the hero-a image (2560 x 1440). */
const GATHER = { x: 0.53, y: 0.825 };
const COUNT = 16;

/**
 * Live threads laid over the rendered ones: they drift, part around the pointer, and pull tight
 * as the page scrolls. Fills the same box as the render, so both share its framing.
 */
export function HeroThreads({ progress }: { progress: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0, h = 0, raf = 0, last = 0, time = 0, visible = true;
    let stroke: CanvasGradient | string = "transparent";
    const goal = { x: 0, y: 0 };
    const mouse = { x: -999, y: -999, force: 0, wanted: 0 };
    const lines = Array.from({ length: COUNT }, (_, i) => ({
      u: (i / (COUNT - 1)) * 2 - 1,
      a: (i * 2.399) % 6.283, // golden angle: phases never line up
      b: (i * 4.13) % 6.283,
      speed: 0.22 + ((i * 7) % 5) * 0.05,
      width: 0.7 + ((i * 3) % 4) * 0.25,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // the same fit as the image, anchored bottom right: by width on squarish screens, by height otherwise
      const scale = window.innerWidth / window.innerHeight <= 1.5 ? w / 2560 : h / 1440;
      goal.x = w - 2560 * scale * (1 - GATHER.x);
      goal.y = h - 1440 * scale * (1 - GATHER.y);
      const fade = g.createLinearGradient(0, 0, goal.x, 0);
      fade.addColorStop(0, "rgb(184 186 185 / 0.1)");
      fade.addColorStop(0.45, "rgb(228 229 226 / 0.55)");
      fade.addColorStop(1, "rgb(228 229 226 / 0)");
      stroke = fade;
    };

    const draw = (now: number) => {
      raf = visible ? requestAnimationFrame(draw) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      mouse.force += (mouse.wanted - mouse.force) * Math.min(1, dt * 5);
      const loose = 1 - Math.min(1, progress.get() * 1.5);
      const spread = h * 0.11 * (0.12 + 0.88 * loose);

      g.clearRect(0, 0, w, h);
      g.strokeStyle = stroke;
      for (const l of lines) {
        g.lineWidth = l.width;
        g.beginPath();
        for (let x = -10; x <= goal.x; x += 12) {
          const free = 1 - Math.max(0, x) / goal.x;
          const open = Math.min(1, free * 1.7) ** 1.4;
          const wave = Math.sin(x * 0.0062 + l.a + time * l.speed) + 0.5 * Math.sin(x * 0.0117 + l.b - time * l.speed * 1.4);
          let y = goal.y + l.u * 8 + (l.u * 0.7 + wave * 0.6) * spread * open;
          const dx = x - mouse.x, dy = y - mouse.y;
          y += (dy < 0 ? -1 : 1) * 46 * mouse.force * open * Math.exp(-(dx * dx) / 16000 - (dy * dy) / 5200);
          if (x === -10) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const box = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - box.left) / box.width) * w;
      mouse.y = ((e.clientY - box.top) / box.height) * h;
      mouse.wanted = 1;
    };
    const onLeave = () => { mouse.wanted = 0; };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); }
    });
    io.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [progress]);

  return <canvas ref={ref} className="absolute inset-0 size-full max-sm:hidden" aria-hidden="true" />;
}
