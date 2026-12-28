export type RenderName = "hero-a" | "hero-b" | "hero-m-a" | "hero-m-b" | "core" | "cta";

const SIZE: Record<RenderName, [w: number, h: number, small: number]> = {
  "hero-a": [2560, 1440, 1440],
  "hero-b": [2560, 1440, 1440],
  "hero-m-a": [1200, 1300, 800],
  "hero-m-b": [1200, 1300, 800],
  core: [1100, 1100, 640],
  cta: [2560, 1100, 1280],
};

export const renderSrcSet = (name: RenderName) => {
  const [w, , s] = SIZE[name];
  return `/render/${name}-${s}.webp ${s}w, /render/${name}-${w}.webp ${w}w`;
};

/** One of the titanium renders in public/render (decorative, transparent ground). */
export function Render({ name, sizes, className, priority = false }: {
  name: RenderName;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const [w, h, s] = SIZE[name];
  return (
    <img
      src={`/render/${name}-${s}.webp`}
      srcSet={renderSrcSet(name)}
      sizes={sizes}
      width={w}
      height={h}
      alt=""
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      draggable={false}
      className={className}
    />
  );
}
