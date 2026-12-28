# Neura — landing page

React 19 + Vite + TypeScript + Tailwind CSS v4, prerendered to static HTML at build time (the page reads in full without JavaScript, then hydrates). English and Persian (RTL), dark only. It doesn't depend on `neura-web` or `neura-api`.

```
landing/
├── index.html                 # Vite entry; head tags; <!--app--> is replaced by the prerendered page
├── scripts/
│   ├── prerender.mjs          # renders src/entry-server.tsx into dist/index.html, fills in __SITE_URL__
│   └── render/                # the titanium renders: scene.py (geometry, material, lights), final.py (all sizes)
├── public/
│   ├── fonts/                 # Geist, Geist Mono, Vazirmatn (woff2, self-hosted)
│   ├── icons/                 # favicon (the titanium N)
│   ├── render/                # the renders, two widths each, WebP with transparency
│   ├── screens/               # real app screens for the story section, per language, in the page's greys
│   ├── share.jpg              # 1200 x 630 social image
│   └── privacy.html           # static page linked from the footer
└── src/
    ├── App.tsx                # section order
    ├── components/            # Nav, Hero (+ HeroThreads), Story, AgentDemo, Connected, Control, Cta, Footer,
    │                          # Render (image sizes), Logo (vector N), Icon
    ├── i18n/                  # en.ts (source of truth, typed) + fa.ts, I18nProvider
    ├── lib/                   # config (APP_URL, contact), ui (cn, CONTAINER, btn(), shared class recipes), useMotionSetup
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

| Variable | What it is |
|---|---|
| `VITE_APP_URL` | Where "Get started" / "Sign in" point: `APP_URL + /signup` or `/login` |
| `VITE_SITE_URL` | This page's own origin, for the share image and `og:url`. Optional on Render, which sets `RENDER_EXTERNAL_URL` |

The contact address and LinkedIn link are in `src/lib/config.ts` (the address is also in `public/privacy.html`).

## Design

**Titanium palette only**: `obsidian` (ground), `titanium` (surfaces), `graphite` (raised), `silver`, `platinum` (text), `mist` (quiet text). The default Tailwind palette is switched off, so no other colour exists. Use `silver`, not `mist`, for small text on `graphite`.

**One idea carries the pictures**: loose threads (a complicated life) resolve into one folded N (Neura). The hero shows the whole move; the connected section has the finished N as its core; the close has the calm band. Never mirror the N in RTL.

- `js:` applies once the inline script has put `js` on `<html>`, so anything hidden for an animation is visible without scripts.
- `fa:` applies on the Persian page (font, leading, no negative tracking). Direction uses logical utilities (`ms-`, `pe-`, `start-`, `text-start`).

Repeated recipes live in `src/lib/ui.ts` (`btn(variant, size)`, `CONTAINER`, `SECTION_TITLE`, `REVEAL`, …). `cn()` uses tailwind-merge extended with the theme's sizes (`text-display`, `text-section`, `text-title`, `text-lead`); add any new `--text-*` size there too, or it gets merged away as a colour.

## Language

English is prerendered. The language button stores the choice in localStorage (`neura-landing-lang`); `?lang=fa` also works. Every string lives in `src/i18n/en.ts` with its Persian twin in `fa.ts` (typed, so a missing key fails `tsc`).

## The agent demo

`AgentDemo` is a scripted replay with sample data, labelled as a demo. It never calls the API; Approve / Reject only change the page. Its wording and flow follow the app (`neura-web/src/features/assistant`), and the three levels in `Control` follow the approval rules in `neura-api/src/modules/assistant/assistant.operations.ts`: keep them true when those change.

## Renders

Original images, path-traced with [Mitsuba 3](https://www.mitsuba-renderer.org) from code. To change them, in a virtualenv (Python 3.11):

```bash
pip install mitsuba==3.6.4 numpy pillow
cd scripts/render
python scene.py hero out/test 0.3 32 ab   # quick test: shot, output, scale, samples, lights
python final.py ../../public/render       # every shot at full size (about 20 minutes on 8 threads)
```

The hero is rendered under two lights (`a`, `b`); the page fades between them.

## App screens

`public/screens/{en,fa}-{today,goal,plan}-{960,1920}.webp` are 16:9 captures (1600 x 900, sidebar open) of the running web app (`/`, `/goal/:id`, `/assistant` with a plan waiting for approval), dark theme, with a demo account, then turned to grey to stay in the palette. The data is seeded, and so are the two pieces of AI text in them (the briefing summary and the plan): they are samples, not model output, which is why the page labels them "sample data". Retake them when those pages change.

## Motion

- Hero: a staged entrance and a slow float. The pointer moves the light and turns the object a little, and the live threads (`HeroThreads`, a 2D canvas) part around it. On wide screens the hero is a sticky block: scrolling pulls the threads tight, brings the N closer and parts the two lines. On touch the light cycles slowly.
- Story: the app screen stays in view and changes as each step passes. Native scrolling, nothing hijacked.
- Agent demo: plays once when seen, with Replay.
- `prefers-reduced-motion` turns all of it off and shows the finished states; `prefers-reduced-transparency` makes the nav solid.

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

- Fonts are licensed under the SIL Open Font License; Motion is MIT.
