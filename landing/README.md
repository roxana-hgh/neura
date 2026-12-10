# Neura — landing page

React 19 + Vite + TypeScript + Tailwind CSS v4, prerendered to static HTML at build time (the page reads in full without JavaScript, then hydrates). English and Persian (RTL), dark only. It doesn't depend on `neura-web` or `neura-api`.

```
landing/
├── index.html                 # Vite entry; <!--app--> is replaced by the prerendered page
├── scripts/prerender.mjs      # renders src/entry-server.tsx into dist/index.html
├── public/
│   ├── fonts/                 # Geist, Geist Mono, Vazirmatn (woff2, self-hosted)
│   ├── icons/                 # favicon (same as the app)
│   └── screens/{en,fa}/       # real app screenshots, 1280w + 2400w WebP
└── src/
    ├── App.tsx                # section order
    ├── components/            # Nav, Hero (+ CaptureDemo), Manifesto, Workflow, Features,
    │                          # Assistant, Principles, Faq, Cta, Footer, TiltFrame, Shot
    ├── i18n/                  # en.ts (source of truth, typed) + fa.ts, I18nProvider
    ├── lib/                   # config (APP_URL), ui (cn, CONTAINER, btn(), shared class recipes), useMotionSetup
    └── styles/index.css       # Tailwind: @theme tokens, js: / fa: variants, fonts, base layer
```

## Run

```bash
cd landing
npm install
npm run dev        # http://localhost:5174 (also started by `npm run dev` at the repo root)
npm run build      # type-check, client build, SSR build, prerender → dist/
npm run preview    # serve dist/
```

## Configure

`VITE_APP_URL` (see `.env.example`) is where "Get started" / "Sign in" point: `APP_URL + /signup` or `/login`.

## Styling

Tailwind v4 (`@tailwindcss/vite`), utilities in the components. `src/styles/index.css` holds the `@theme` tokens (the default palette is switched off, so only the app's colours exist: `bg-paper`, `text-ink`, `border-rule`, `text-muted`, …), two variants and a small base layer:

- `js:` applies once the inline script has put `js` on `<html>`, so anything hidden for an animation is visible without scripts.
- `fa:` applies on the Persian page (font, leading, no negative tracking). Direction uses logical utilities (`ms-`, `pe-`, `start-`, `text-start`).

Repeated recipes live in `src/lib/ui.ts` (`btn(variant, size)`, `CONTAINER`, `SECTION_TITLE`, `REVEAL`, …). `cn()` uses tailwind-merge extended with the theme's sizes (`text-display`, `text-section`, `text-title`, `text-lead`); add any new `--text-*` size there too, or it gets merged away as a colour.

## Language

English is prerendered. The language button stores the choice in localStorage (`neura-landing-lang`); `?lang=fa` also works. Every string lives in `src/i18n/en.ts` with its Persian twin in `fa.ts` (typed, so a missing key fails `tsc`). Screenshots switch with the language.

## Screenshots

Captured from the running app (`neura-web` + `neura-api` locally) with a seeded demo account, dark theme, 1440 x 900 at 2x, then converted to WebP. To refresh them, re-capture the same routes (`/`, `/tasks`, `/calendar`, `/habits`, `/goals`, `/notes`, `/assistant`, `/focus`, `/brainstorms`, `/reminders`, and the search palette) in both languages and keep the file names.

## Motion

- Lenis smooth scroll; the hero dashboard tilts flat as it scrolls in; the workflow section pins and swaps screens with the scroll; manifesto words light up with the scroll.
- Screenshot frames lean toward the mouse (springs, no overshoot) with a shadow that moves the other way and a soft glare.
- `prefers-reduced-motion` turns all of it off (no smooth scroll, no tilt, no typing); `prefers-reduced-transparency` makes the nav solid.

## Deploy

Any static host. On Render: **New → Static Site**

| Setting | Value |
|---|---|
| Root directory | `landing` |
| Build command | `npm ci && npm run build` |
| Publish directory | `dist` |
| Environment | `VITE_APP_URL` = the deployed neura-web origin (no trailing slash) |

Node 22 (`.node-version`, `engines`). Every package the build needs is in `dependencies`, so a production install (no devDependencies) still builds. `VITE_APP_URL` is read at build time: change it, then redeploy.

## Notes

- Fonts are licensed under the SIL Open Font License; Lenis and Motion are MIT.
