<div align="center">

# 🧠 Neura

**A full-stack productivity app that brings tasks, events, notes, habits, goals, reminders, shopping lists and focus sessions into one place, with an AI assistant that works across all of them.**

[**Website**](https://neura-x2fu.onrender.com) · [**Live App**](https://neura-react.onrender.com) · [Report a Bug](https://github.com/roxana-hgh/neura/issues) · [Request a Feature](https://github.com/roxana-hgh/neura/issues)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)

</div>

> **Note:** the backend runs on Render's free tier and spins down after inactivity. The first request may take 30–60 seconds while the server wakes up.

<p align="center">
  <img src="landing/public/screens/en-today-1920.webp" alt="The Neura dashboard, with sample data: daily briefing, priority tasks and today's timeline" width="800" />
</p>

---

## Table of Contents

- [About](#about)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Key Engineering Decisions](#key-engineering-decisions)
- [API Overview](#api-overview)
- [Data Model](#data-model)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [License](#license)
- [Author](#author)

---

## About

Neura goes well beyond a basic to-do list. It connects tasks and appointments with long-term goals, recurring reminders, habit tracking, notes and deep-work sessions. Its AI assistant works across the whole workspace in natural language, and asks for approval before it makes risky changes.

It was built as a complete, realistic full-stack application, with authentication, a relational database, a typed API, background notifications, two languages and a production deployment, rather than a scoped-down demo.

- **Website:** https://neura-x2fu.onrender.com (what Neura is, in English and Persian)
- **App:** https://neura-react.onrender.com (sign up and use it)

---

## Features

### Planning & execution
- **Tasks**: lists, subtasks, priorities, color-coded tags, due dates with an optional time, and repeating tasks. Sort by due date, group by date, or drag tasks into your own order.
- **Events**: appointments with a time and place, all-day or repeating, with an optional push reminder before they start.
- **Calendar**: month, week and day views of tasks and events, with an hourly time grid, day overview, overdue indicators and keyboard shortcuts (`←` `→` `T` `M` `W` `D`). The week start day is configurable.
- **Goals**: week / month / quarter / 6-month / year / custom periods, one level of sub-goals, and four progress measures (`numeric`, `milestone`, `task`, `manual`). The API computes pace and a "needs review" state. Goals link to tasks, notes and reminders, and keep a history timeline.
- **Reminders**: one-off or recurring (daily / weekly / monthly / yearly, every N, optional end), timezone-aware, with snooze, skip and pause. They can link to a goal, task or note, and goal presets auto-create review reminders.

### Capture & reflect
- **Quick capture**: a bar on almost every page. Type anything, and AI sorts it into tasks, events, reminders, shopping items, ideas or notes, shown as editable cards to check before saving.
- **Brainstorm inbox**: save an idea with Enter and turn it into a task, reminder or shopping items later. Includes daily and weekly reset flows for reviewing the inbox.
- **Notes**: a full-page rich-text editor (TipTap) with autosave, folders, links to goals, tasks and lists, inline images, toggle blocks, highlighted code blocks and link cards (YouTube, X, GitHub, Spotify and more).
- **Shopping lists**: quick add that understands quantities ("2 kg apples"), grouping by category, estimated prices and "buy again" suggestions.
- **Habits**: daily logging with streaks, colors, and week / month / year views.
- **Focus timer**: focus sessions with tags, history, and lifetime and period stats.

### AI assistant
- **Works across the workspace**: tasks, habits, goals, reminders, events, notes, brainstorms and shopping lists, through tool calling.
- **Asks before risky changes**: deletes, bulk updates and plans arrive as a proposal you can edit, approve or reject. Simple requests run at once, with Undo where it is safe.
- **Shows its work**: each real step is streamed as it happens, and answers list the records they are based on.
- **Remembers**: conversations are stored and searchable, items can be mentioned with `/`, and custom instructions are supported. It answers in English or Persian.

### Insight & automation
- **Dashboard ("Today")**: a daily briefing with a suggested next step, priority tasks, a timeline of the day, habits this week, upcoming items and goals.
- **Global search**: a command palette (`Ctrl`/`⌘` `K` or `/`) over everything in the workspace.
- **Notifications**
  - *In-app:* toasts for newly due reminders with Done / Snooze actions, plus a header notification center.
  - *Web Push:* background notifications with action buttons, event reminders, a morning task brief and an evening nudge, all timezone-aware.

### Platform
- Email/password and Google sign-in with cookie-based sessions.
- English and Persian, with a full right-to-left layout.
- Installable as an app on desktop and mobile (it still needs a connection).
- Responsive layout with a light/dark theme, and settings for profile, language, week start day and notifications.

---

## Tech Stack

**Frontend (`neura-web`)**

| | |
|---|---|
| Framework | React 19 (React Compiler) + Vite 7 |
| Language | TypeScript 5.9 (strict) |
| Server state | TanStack Query v5 |
| UI state | Zustand v5 |
| Routing | React Router v7 |
| Forms | react-hook-form + Zod v4 |
| UI | Tailwind CSS v4 + shadcn/ui (Radix) |
| Charts | Recharts (shadcn `chart`) |
| Rich text | TipTap |
| Drag and drop | dnd-kit |
| i18n | i18next + react-i18next (English, Persian with RTL) |
| Dates | date-fns |
| HTTP | Axios |
| Auth client | Better Auth |

**Backend (`neura-api`)**

| | |
|---|---|
| Runtime | Node.js + Express 5 |
| Language | TypeScript |
| ORM | Prisma 6 |
| Database | PostgreSQL (Neon, serverless) |
| Auth | Better Auth (email + password, Google, cookie sessions) |
| Validation | Zod v4 |
| AI | Groq with tool calling, optional OpenRouter fallback |
| Push | Web Push (VAPID) |
| Security | Helmet, express-rate-limit |

**Landing page (`landing`)**

| | |
|---|---|
| Framework | React 19 + Vite 7, prerendered to static HTML |
| Styling | Tailwind CSS v4 |
| Animation | Motion |

**Infrastructure**

| | |
|---|---|
| Backend hosting | Render (Web Service) |
| Web app and landing page hosting | Render (Static Sites) |
| Database | Neon (serverless Postgres) |
| CI/CD | Auto-deploy from GitHub on push |

---

## Architecture

Neura is a monorepo with three independently deployable apps. The API and the web app are organized **by feature/module** rather than by file type.

```
neura/
├── package.json        # `npm run dev` runs API + web + landing together
├── neura-api/          # Express + Prisma backend
│   ├── prisma/schema.prisma
│   └── src/
│       ├── index.ts, app.ts
│       ├── config/     # the only place that reads process.env
│       ├── lib/        # Prisma, Better Auth, Groq, Web Push clients
│       ├── middleware/ # auth guard, rate limiting, error handling
│       ├── utils/
│       └── modules/    # routes → controller → service, one folder per resource
│           ├── tasks/  notes/  habits/  focus-sessions/  users/
│           ├── goals/  reminders/  events/  brainstorms/  shopping/
│           ├── intentions/  notifications/  search/  capture/
│           └── assistant/  auth/
│
├── neura-web/          # React + Vite frontend
│   └── src/
│       ├── app/        # App root + router
│       ├── layouts/    # App shell: sidebar, header, mobile dock, capture bar
│       ├── features/   # Self-contained feature modules
│       │   ├── tasks/  events/  notes/  habits/  focus/  goals/
│       │   ├── reminders/  brainstorms/  shopping/  notifications/
│       │   ├── assistant/  search/  dashboard/
│       │   └── settings/  auth/  pwa/
│       ├── components/ # ui (shadcn primitives) + shared
│       ├── i18n/       # English and Persian texts, one file per feature
│       └── hooks/  lib/  stores/  types/
│
└── landing/            # Prerendered landing page (see landing/README.md)
```

### Backend layering

| Layer | Responsibility |
|---|---|
| **Routes** | Paths and HTTP methods only |
| **Controller** | Reads the request, validates input, picks the status code |
| **Service** | Business logic and all Prisma queries; framework-agnostic; throws typed `HttpError`s |

Authentication is applied once at mount level (`app.use("/api/<name>", requireAuth, …)`), and every query is scoped to the authenticated user.

### Frontend conventions

- Feature folders own their pages, components, hooks, stores, schemas and types. Cross-feature imports are limited to a few explicit integration points (router, layout, dashboard).
- A single `@/` import alias, with no barrel files, which keeps Fast Refresh reliable and avoids circular imports.
- **Server state** lives entirely in TanStack Query; **Zustand** holds UI-only state (filters, timer, theme).

---

## Key Engineering Decisions

- **Cross-site authentication.** The frontend and backend live on different Render subdomains, so production uses `SameSite=None; Secure` cookies, while local development keeps `SameSite=Lax`.
- **Prisma on serverless Postgres.** Neon needs a pooled connection for runtime queries and a direct connection for migrations, since Prisma's migration engine doesn't work through a pooler.
- **Atomic notification delivery.** The in-process scheduler claims every send before pushing it (`Reminder.firedAt`, per-day digest markers), so a notification is never sent twice, even if the cron endpoint and the scheduler overlap.
- **Timezone-correct recurrence.** Reminders are stored in UTC with the user's IANA timezone, and recurrence keeps wall-clock time across DST changes.
- **Safe service worker.** The push service worker handles only `push` and `notificationclick`. It has no fetch handler and caches nothing, which rules out stale-bundle problems.
- **Signed action tokens.** Push action buttons (Done / Snooze) call a public endpoint with an HMAC-signed token that carries the reminder occurrence, so a stale button does nothing.
- **AI approval rules live in code.** The server, not the prompt, decides which changes need approval. A proposal is a stored set of validated operations; approving claims it atomically, and records that changed in the meantime are refused.
- **Resilient AI layer.** The client rotates through a pool of Groq models on rate limits, applies cooldowns, optionally falls back to free OpenRouter models, and returns a busy response with a retry time when every model is unavailable. The tool loop is bounded, and tools are loaded by area to fit small token limits.
- **Rules decide, AI words it.** The dashboard's next step and insights are pure functions over live data. The model only writes the summary, and numbers that aren't in the facts are rejected.
- **Accurate analytics.** A dedicated `completedAt` timestamp is set on toggle, instead of inferring completion from the due date.
- **Local-date safety.** Dates are formatted with `date-fns` (`yyyy-MM-dd`) rather than `toISOString()`, which shifts local midnight to the previous day in timezones ahead of UTC.
- **Autosaving editor.** Notes save with a debounce, never overlap requests, and flush on unmount, tab hide and `Ctrl+S`. The first save of a new note swaps the URL without remounting the editor.
- **Perceptually consistent theming.** Light and dark themes use OKLCH color tokens with deliberately spaced chart hues.
- **Monorepo, independent deploys.** Each app deploys as its own Render service scoped to its subdirectory, so a backend change doesn't rebuild the frontend.

---

## API Overview

All routes are prefixed with `/api` and require a session, except `/api/auth/*` and two public notification endpoints.

| Base | Description |
|---|---|
| `/auth/*` | Better Auth: sign-in, sign-up, session, sign-out |
| `/tasks` | Tasks, calendar feed (`GET /calendar`), toggle, manual order, subtasks |
| `/tasks/lists`, `/tasks/tags` | Task lists and tags |
| `/events` | Events CRUD, upcoming / past, calendar occurrences |
| `/notes` | Notes CRUD, links, link previews |
| `/notes/folders` | Note folders |
| `/habits` | Habits CRUD, overview by view/date, entry toggle |
| `/focus-sessions` | Sessions CRUD and stats |
| `/goals` | Goals and sub-goals, lifecycle (status, extend, archive), progress, notes, tasks, links |
| `/reminders` | Reminders CRUD, counts, link options, complete / skip / snooze / pause / resume / reopen |
| `/brainstorms` | Inbox, keep, process (→ task / reminder / shopping), restore |
| `/shopping` | Shopping lists and items, clear bought, uncheck all, suggestions |
| `/intentions` | "These days" focuses on the dashboard |
| `/search` | Search across the workspace |
| `/capture` | Quick capture: `POST /parse` (AI), `POST /commit` |
| `/notifications` | Push subscription, settings, inbox, test. Public: `POST /action`, `POST /dispatch` |
| `/users` | Profile (`/me`) |
| `/assistant` | Streamed chat (NDJSON), conversations, proposals (approve / reject / edit / undo), daily briefing |

A health check is available at `GET /health`.

---

## Data Model

Core Prisma models: `User`, `TaskList`, `Task`, `SubTask`, `TaskTag`, `Event`, `Note`, `NoteFolder`, `Habit`, `HabitEntry`, `FocusSession`, `Goal`, `GoalLog`, `Reminder`, `ReminderLog`, `Brainstorm`, `ShoppingList`, `ShoppingItem`, `Intention`, `Conversation`, `ConversationMessage`, `AssistantProposal`, `PushSubscription`, `NotificationSettings`, plus the Better Auth tables (`Session`, `Account`, `Verification`).

- All IDs are `cuid()` strings, and child rows cascade with their user.
- Goals support a single level of sub-goals via `parentId`, and link to tasks and notes.
- Reminders link to at most one goal, task or note.
- A repeating event is a single row; its occurrences are computed.
- A task created from a goal page is hidden from the main Tasks view unless `showInTasks` is enabled.

See [`neura-api/prisma/schema.prisma`](neura-api/prisma/schema.prisma) for the full schema.

---

## Getting Started

### Prerequisites

- Node.js **22.12+**
- A PostgreSQL database (local, or a free [Neon](https://neon.tech) instance)
- A [Groq](https://console.groq.com) API key (for the AI assistant and quick capture)

### 1. Clone and install

```bash
git clone https://github.com/roxana-hgh/neura.git
cd neura

npm install                 # root (runs all apps with one command)
cd neura-api && npm install
cd ../neura-web && npm install
cd ../landing && npm install
cd ..
```

### 2. Configure the environment

Create `neura-api/.env` and `neura-web/.env` (see [Environment Variables](#environment-variables)).

### 3. Set up the database

```bash
cd neura-api
npx prisma generate
npx prisma migrate dev
cd ..
```

### 4. Run

```bash
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:3000
- Landing page: http://localhost:5174

---

## Environment Variables

**`neura-api/.env`**

```dotenv
# Database (Neon: pooled URL for runtime, direct URL for migrations)
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

# Auth
BETTER_AUTH_URL="http://localhost:3000"
BETTER_AUTH_SECRET="<openssl rand -base64 32>"   # required when NODE_ENV=production
CORS_ORIGIN="http://localhost:5173"

# Google sign-in (optional)
# Redirect URI: <BETTER_AUTH_URL>/api/auth/callback/google
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# AI assistant
GROQ_API_KEY="<your Groq API key>"
OPENROUTER_API_KEY=""   # optional: free fallback models when Groq is rate-limited

# Web Push (optional; push is disabled when unset)
# Generate with: npx web-push generate-vapid-keys
VAPID_PUBLIC_KEY=""
VAPID_PRIVATE_KEY=""
VAPID_SUBJECT="mailto:you@example.com"

# Optional: lets an external scheduler call POST /api/notifications/dispatch
CRON_SECRET=""

# Optional: proxy hops in front of the API (default: 1 in production, 0 locally)
# TRUST_PROXY=1

PORT=3000
NODE_ENV="development"
```

**`neura-web/.env`**

```dotenv
# API origin, without the /api suffix
VITE_API_URL=http://localhost:3000
```

**`landing/.env`** (optional)

```dotenv
# Where "Get started" and "Sign in" point (default: the deployed app)
VITE_APP_URL=http://localhost:5173

# The page's own origin, for share images. Not needed on Render.
VITE_SITE_URL=
```

---

## Scripts

| Location | Command | Description |
|---|---|---|
| root | `npm run dev` | Run API, web and landing together |
| `neura-web` | `npm run dev` / `build` / `preview` | Vite dev server, production build, preview |
| `neura-web` | `npm run lint` | ESLint |
| `neura-web` | `npx tsc -p tsconfig.app.json --noEmit` | Type-check (`vite build` doesn't type-check) |
| `neura-api` | `npm run dev` | API with auto-reload |
| `neura-api` | `npm run build` / `npm start` | Build (`prisma generate`, `tsc`, `tsc-alias`, then `prisma migrate deploy` on the database in `.env`), then `node dist/index.js` |
| `neura-api` | `npx tsc --noEmit` | Type-check |
| `neura-api` | `npx prisma migrate dev` | Run database migrations |
| `landing` | `npm run dev` / `build` / `preview` | Dev server (port 5174), type-check + prerendered build, preview |

---

## Deployment

All three apps are deployed on **Render** and auto-deploy on push, scoped to their own subdirectory:

- **`neura-api`**: Web Service. Build runs `npm run build`, which also applies pending migrations; start runs `node dist/index.js`. The build needs `typescript`, `tsc-alias` and all `@types/*` packages in `dependencies`, because Render doesn't install `devDependencies`.
- **`neura-web`**: Static Site (`npm run build`, publish `dist`).
- **`landing`**: Static Site (`npm ci && npm run build`, publish `dist`), with `VITE_APP_URL` set to the deployed web app.
- **Database**: Neon serverless Postgres.

Set `NODE_ENV=production`, `BETTER_AUTH_SECRET`, `CORS_ORIGIN` (the deployed frontend URL) and `BETTER_AUTH_URL` (the deployed API URL) in production. Notifications run on an in-process scheduler; on a free tier that sleeps, point an external cron at `POST /api/notifications/dispatch` with the `x-cron-secret` header to keep them reliable.

---

## Roadmap

- [ ] Expense tracker module with charting and aggregation
- [ ] Settings: data export, account deletion, 2FA, email change
- [ ] Route-level code splitting to reduce the initial bundle
- [ ] Automated test suite and CI checks

---

## License

This project is available for portfolio and educational reference. Contact the author for reuse permissions.

---

## Author

Built by **Roxana Haghgoo**
[LinkedIn](https://www.linkedin.com/in/roxana-haghgoo/) · [Email](mailto:haghgoo.roxana@gmail.com)