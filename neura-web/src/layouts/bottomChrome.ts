/**
 * Shared rules for the bottom UI: the `MobileDock` tab bar on phones and the `CaptureBar` on every size.
 */

/** Full-screen editors with their own bottom toolbar: no dock and no capture bar */
const NO_DOCK_ROUTES = [/^\/note\//, /^\/notes\/add/];

export const hidesDock = (pathname: string) => NO_DOCK_ROUTES.some((re) => re.test(pathname));

/** The assistant page has its own composer, so the capture bar steps aside there. */
export const hasComposer = (pathname: string) => /^\/assistant/.test(pathname);
export const showsCaptureBar = (pathname: string) => !hidesDock(pathname) && !hasComposer(pathname);

/**
 * Space kept free under the page content, as the CSS variable `--dock-space`:
 * the dock (3.5rem) + its 0.75rem bottom gap + a 0.75rem gap above it on phones, the normal page padding on md+.
 * `<main>`, the capture bar, the assistant chat height and the toasts read it.
 */
export const DOCK_SPACE_CLASS =
  "[--dock-space:1.25rem] max-md:[--dock-space:calc(5rem+env(safe-area-inset-bottom))]";

/** Height of the capture bar (with its gap), added to the toasts' offset where the bar shows. */
export const CAPTURE_SPACE_CLASS = "[--capture-space:4rem]";

/** The same for the assistant page's composer. */
export const COMPOSER_SPACE_CLASS = "[--capture-space:7.5rem]";

/** Marks the capture bar, so the dock can hide while the user types in it (phones). */
export const CAPTURE_BAR_ATTR = "data-capture-bar";
