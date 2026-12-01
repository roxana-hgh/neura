/**
 * Shared rules for the fixed bottom UI on phones (the `MobileDock` tab bar and the
 * `QuickAccessFab` beside it).
 */

/** Full-screen editors with their own bottom toolbar: no dock and no quick access button */
const NO_DOCK_ROUTES = [/^\/note\//, /^\/notes\/add/];

export const hidesDock = (pathname: string) => NO_DOCK_ROUTES.some((re) => re.test(pathname));

/**
 * Space kept free under the page content, as the CSS variable `--dock-space`:
 * the dock (3.5rem) + its 0.75rem bottom gap + a 0.75rem gap above it on phones, the normal page padding on md+.
 * `<main>`, the assistant chat height and the toasts read it.
 */
export const DOCK_SPACE_CLASS =
  "[--dock-space:1.25rem] max-md:[--dock-space:calc(5rem+env(safe-area-inset-bottom))]";
