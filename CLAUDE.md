# Neura

Neura is a full-stack productivity app. It has tasks (with lists and subtasks), rich-text notes, habit tracking, goals (with sub-goals), reminders, events (appointments), shopping lists, a brainstorm inbox, a focus timer, a calendar, an analytics dashboard, and an AI assistant that can manage tasks and habits in natural language.

This file is self-contained. It describes the whole project, so it is useful even without access to the repository (for example inside a Claude Project).

---

## Monorepo layout

```
neura/
├── package.json        # root: `npm run dev` runs API + WEB together (concurrently)
├── README.md
├── CLAUDE.md
├── neura-api/          # Backend: Express 5 + Prisma 6 + PostgreSQL + Better Auth + Groq
└── neura-web/          # Frontend: React 19 + Vite 7 + TypeScript + Tailwind 4 + shadcn/ui
```

Each app is installed and deployed on its own (Render, scoped to its subdirectory). There is no shared code package between them; types are duplicated on the frontend.

### Commands

| Where | Command | What it does |
|---|---|---|
| root | `npm run dev` | Runs API (`ts-node-dev`), WEB (`vite`, 5173) and LANDING (`vite`, 5174) together |
| neura-web | `npm run dev` / `build` / `lint` / `preview` | Vite dev server (port 5173), production build, ESLint |
| neura-web | `npx tsc -p tsconfig.app.json --noEmit` | Type-check. `vite build` does **not** type-check |
| neura-api | `npm run dev` | API with auto-reload (port 3000 by default); `ts-node-dev` with `tsconfig-paths` for the `@/` alias |
| neura-api | `npm run build` / `start` | `prisma generate` + `tsc` + `tsc-alias` (rewrites `@/` in `dist/`); fails on type errors. Then `node dist/index.js` |
| neura-api | `npx tsc --noEmit` | Type-check (must be 0 errors) |
| neura-api | `npx prisma migrate dev` / `npx prisma generate` | DB migrations / client generation |

### Environment variables (names only)

- **neura-web/.env**: `VITE_API_URL` is the API origin with no `/api` suffix, e.g. `http://localhost:3000`.
- **neura-api/.env**:
  - `DATABASE_URL`, `DIRECT_URL`: Postgres on Neon
  - `BETTER_AUTH_URL`
  - `BETTER_AUTH_SECRET`: read by Better Auth directly; required when `NODE_ENV=production`, otherwise the server crashes
  - `CORS_ORIGIN`: the deployed frontend URL
  - `GROQ_API_KEY`
  - `OPENROUTER_API_KEY`: optional, free fallback models used when the Groq ones are rate-limited
  - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`: Web Push (`npx web-push generate-vapid-keys`). Push is off when unset; the private key also signs notification action tokens
  - `CRON_SECRET`: optional, lets an external scheduler call `POST /api/notifications/dispatch`
  - `TRUST_PROXY`: optional, proxy hops in front of the API (default `1` in production, `0` locally) so `req.ip` is the client's IP for rate limiting
  - `PORT`
  - `NODE_ENV`

---

## Frontend (`neura-web`)

### Stack

- **Core:** React 19 (with the React Compiler babel plugin), Vite 7, TypeScript 5.9 in strict mode
- **Server state:** TanStack Query v5
- **UI-only state:** Zustand v5
- **Routing:** React Router v7 (`createBrowserRouter`)
- **Forms:** react-hook-form + zod v4 (`@hookform/resolvers`)
- **UI:** Tailwind CSS v4 + shadcn/ui (new-york style, Radix, lucide icons)
- **Charts:** Recharts via shadcn `chart`
- **Rich text:** TipTap
- **Drag and drop:** dnd-kit (`@dnd-kit/core`, `/sortable`, `/modifiers`, `/utilities`), only for the task list's manual order
- **Dates:** date-fns
- **Assistant chat:** react-markdown + remark-gfm
- **Toasts:** sonner
- **HTTP:** Axios
- **Auth client:** Better Auth (`better-auth/react`)
- **i18n:** i18next + react-i18next (English default, Persian with RTL); Vazirmatn font via `@fontsource-variable/vazirmatn`

### Architecture: feature-based modules

The code is organized **by feature**, not by file type. Each feature folder is self-contained and owns its pages, components, hooks, stores, schemas, types and utils. The **only integration points** between features are:

- `app/router.tsx`: wires every feature's pages to URLs
- `layouts/`: the app shell (sidebar menu, header, `QuickAccessFab`)
- `features/dashboard/`: composes widgets from other features

Shared, feature-agnostic code lives in `components/ui`, `components/shared`, `hooks`, `lib`, `stores` and `types`.

### Directory structure (`neura-web/src`)

```
src/
├── main.tsx                       # Entry: mounts <App/>, imports index.css and themeStore (applies theme)
├── index.css                      # Tailwind v4 + theme tokens (light/dark CSS variables)
├── app/
│   ├── App.tsx                    # QueryClientProvider + RouterProvider
│   └── router.tsx                 # All routes (see "Routes" below)
├── layouts/
│   ├── AppLayout.tsx              # SidebarProvider + SidebarNav + Header + <Outlet/> + Toaster
│   ├── Header.tsx                 # App bar: left = sidebar trigger (md+, or wherever the dock is hidden) + logo on phones;
│   │                              # right = search, bell, user menu
│   ├── MobileDock.tsx             # Phones (< md): floating pill tab bar: Tasks · Habits · Ideas · Assistant · Menu (opens the sidebar);
│   │                              # due-task count + new-ideas dot. Hidden on the note editor
│   ├── bottomChrome.ts            # hidesDock / showsCaptureBar(pathname), DOCK_SPACE_CLASS (`--dock-space`), CAPTURE_SPACE_CLASS
│   ├── CaptureBar.tsx             # Prompt bar at the bottom of every page (not the note editor or /assistant): quick capture
│   │                              # with AI review cards, questions go to the assistant (see "Quick capture")
│   ├── NeuraLogo.tsx              # Titanium N tile (same mark as the favicon), shared by SidebarNav, Header, sign-in and 404
│   ├── SidebarNav.tsx             # Main navigation menu (also lists task lists, "add list")
│   └── UserProfileMenu.tsx        # Avatar dropdown, sign out
├── features/
│   ├── auth/
│   │   ├── components/            # LoginForm, SignUpForm, LoginSignUpLayout,
│   │   │                          # ProtectedRoute (requires session), GuestRoute (redirects if logged in)
│   │   └── pages/                 # LoginPage, SignUpPage
│   ├── tasks/
│   │   ├── components/            # AddTask, EditTask, TaskForm, TaskDetail, TaskSearch, NoTasks, TasksSummary,
│   │   │   │                      # TasksCompletedChart, TaskSortMenu, Task.styles.css
│   │   │   ├── calendar/          # CalendarHeader, CalendarMonthView, CalendarWeekView, CalendarDayView, CalendarTimeGrid,
│   │   │   │                      # CalendarDaySheet, DayOverview, CalendarWeekTaskCard, CalendarTaskChip (see "Calendar" below)
│   │   │   ├── lists/             # AddNewList, EditList, ListForm, ListCardItem, NoList
│   │   │   ├── tags/              # TagChip, TagColorPicker, TagPicker (search-or-create popover), TagManagerDialog,
│   │   │   │                      # TagFilter (header button), ActiveTagFilters, TaskTagsEditor (in TaskDetail)
│   │   │   └── task-list/         # TasksList, TaskListItem (`compact` for the dashboard), TaskSections,
│   │   │                          # TaskSectionsSkeleton, SortableTaskList (drag-and-drop in the Custom sort)
│   │   ├── hooks/                 # useTasks (tasks, lists, subtasks queries/mutations), useCalendarTasks,
│   │   │                          # useTaskTags (tags CRUD, useSetTaskTags)
│   │   ├── pages/                 # TasksPage, CalendarPage, AllListsPage, SingleListPage
│   │   ├── schemas/               # task.schema, list.schema (zod)
│   │   ├── stores/                # tasksStore (useTasksStore: lists cache + search/priority filters + view mode),
│   │   │                          # calendarStore (useCalendarStore: month/week view, persisted)
│   │   ├── types/                 # task.ts: Task, SubTask, TaskList, TaskWithListName
│   │   └── utils/                 # calendar, colorMapper, groupTasks, taskProgress, taskSelectors,
│   │                              # taskStats (getDueInfo labels, getTaskStats counts),
│   │                              # taskTags (TAG_STYLES, nextTagColor, filterTasksByTags)
│   ├── notes/
│   │   ├── components/            # NoteItem (grid card: preview/thumbnail, color strip, link badges, ⋯ "Move or link" menu)
│   │   │   ├── editor/            # NoteEditor (paper page, autosave), NoteEditorHeader (back, save status,
│   │   │   │   │                  # color, delete), NoteToolbar (top on md+, fixed above the keyboard on mobile)
│   │   │   │   └── nodes/         # CodeBlockView (language picker + copy), LinkEmbedView (link card), LinkProviderIcon
│   │   │   ├── folders/           # FolderFormDialog (name, color, linked goal), DeleteFolderDialog (keep / delete notes)
│   │   │   └── links/             # NoteLinksBar (folder / goal / task / list chips in the editor), LinkPickerPopover
│   │   │                          # (+ LinkPickerList), LinkedNotesSection (notes of a task or list)
│   │   ├── hooks/                 # useNotes (list + search, useNoteList, useNote, useDeleteNote, useLinkedNotes,
│   │   │                          # useNoteLinkOptions, useSetNoteLinks), useNoteFolders, useNoteLinkPickers
│   │   │                          # (picker contents shared by the editor bar and the card menu), useNoteAutosave
│   │   ├── lib/                   # editorExtensions (TipTap config + text/highlight colors), noteImage (compress + insert),
│   │   │                          # codeBlock + codeLanguages (lowlight), linkEmbed (node + paste rule), linkProviders
│   │   ├── pages/                 # AllNotesPage (folder chips, ?folder=all|unfiled|id), NoteEditorPage (/note/new and /note/:id)
│   │   ├── schemas/               # folder.schema
│   │   ├── stores/                # notesStore (useNotesStore: search state)
│   │   ├── types/                 # note.ts: Note, NoteInput, NoteFolder, NoteLinkOptions, LinkPreview
│   │   └── utils/                 # colorMapper (NOTE_COLORS), textPreview (stripHtml, getNotePreview, formatNoteDate)
│   ├── habits/
│   │   ├── components/            # CreateHabitModal, EditHabitModal, HabitListModal, HabitViewTabs,
│   │   │                          # WeekGrid, MonthCalendar, YearHeatmap, DaySquare
│   │   ├── hooks/                 # useHabits (+ create/update/delete, optimistic toggle entry)
│   │   ├── lib/                   # habitDate (unitToDays, habitDueDate)
│   │   ├── pages/                 # HabitsPage
│   │   └── types/                 # habit.ts: Habit, HabitView, HabitsResponse, inputs
│   ├── focus/
│   │   ├── components/
│   │   │   ├── FocusSessionSec.tsx  # Page body: timer + save dialog + history
│   │   │   ├── timer/             # FocusTimer, DurationSelector
│   │   │   └── sessions/          # SessionHistory, SessionCard, SessionFilters, SessionStats,
│   │   │                          # LifetimeSummary, SessionSaveDialog, SessionEditDialog, SessionFormFields
│   │   ├── hooks/                 # useFocusSessions (+ stats)
│   │   ├── pages/                 # FocusTimerPage
│   │   ├── stores/                # focusTimerStore (running timer state)
│   │   ├── types/                 # focusSession.ts
│   │   └── utils/                 # time (formatting helpers)
│   ├── assistant/                 # "Ask Neura", see "AI assistant"
│   │   ├── components/            # NeuraSignal (the mark, one state at a time), WorkspaceHeader, WelcomePanel (empty state),
│   │   │   │                      # ChatMessage (UserMessage, NeuraMessage, NeuraRow, Problem), ActivityTimeline, Composer,
│   │   │   │                      # ShortcutsMenu, ContextPanel (sources), HistorySheet, ItemLink (task in place, rest by link),
│   │   │   │                      # ActionBadge (+ Undo), MarkdownMessage, MentionPicker
│   │   │   ├── preview/           # ActionPreview (approve / edit / reject a proposal), OperationRow, OperationEditor
│   │   │   └── capture/           # CaptureReview (editable list + Save / Cancel / Ask instead), CaptureItemCard (kind, title, fields)
│   │   ├── hooks/                 # useAssistant (send, stop, retry; runs outlive the page), useConversations (list, open, delete,
│   │   │                          # excluded context, capture state), useProposals (approve / reject / edit / undo),
│   │   │                          # useCapture (parse, commit, in chat), useMentionItems, useAskNeura (ask from anywhere:
│   │   │                          # new conversation + navigate), useDailyBriefing (dashboard summary, one automatic try an hour)
│   │   ├── lib/                   # agentState (pure: allowed transitions, reduceRun, agentStateOf), signal (state → mark),
│   │   │                          # runStream (NDJSON reader), activitySteps (step wording), operationFields (labels, from → to,
│   │   │                          # EDITABLE), itemKinds (icon, label, path), modes, mentionItems, captureKinds,
│   │   │                          # toolActions (TOOL_ACTIONS: badge verb, queries to refresh, link per tool)
│   │   ├── stores/                # assistantStore (open conversation, unsent draft, panel, the running request; sessionStorage)
│   │   ├── types/                 # agent.ts (mirrors the API's assistant.types.ts), capture.ts
│   │   └── pages/                 # AssistantPage
│   ├── goals/
│   │   ├── components/            # GoalCard (+ GoalStatusBadge), GoalProgressBar, GoalFormDialog (create/edit goal or
│   │   │                          # sub-goal; quick form + "More options"), GoalProgressPanel (+ UpdateProgressPopover),
│   │   │                          # SubGoalsSection, GoalLinkSections (tasks, notes), GoalTimeline (history),
│   │   │                          # GoalActionDialogs (CloseGoalDialog, ExtendGoalDialog, DeleteGoalDialog)
│   │   ├── hooks/                 # useGoals (list, detail, lifecycle, progress, links, goal tasks)
│   │   ├── lib/                   # goalPeriod (PERIOD_OPTIONS, periodRange, METRIC_OPTIONS, PRESET_OPTIONS, labels)
│   │   ├── pages/                 # GoalsPage, GoalDetailPage
│   │   ├── schemas/               # goal.schema
│   │   ├── stores/                # goalTasksViewStore (task sort + group by sub-goal, persisted)
│   │   ├── types/                 # goal.ts
│   │   └── utils/                 # goalStyles (colors, status / pace / needs-review styles, progressValueLabel),
│   │                              # goalTasks (sortGoalTasks, groupGoalTasks)
│   ├── reminders/
│   │   ├── components/            # ReminderFormDialog, ReminderItem, ReminderList (self-contained, filterable),
│   │   │                          # ReminderQuickAdd, ReminderLinkPicker
│   │   ├── hooks/                 # useReminders (list, counts, link options, complete/skip/snooze/pause/reopen)
│   │   ├── lib/                   # reminderTime (formatWhen, describeRepeat, presets, grouping), linkIcons
│   │   ├── pages/                 # RemindersPage
│   │   ├── schemas/               # reminder.schema
│   │   └── types/                 # reminder.ts
│   ├── events/
│   │   ├── components/            # EventFormDialog (create / edit the series, delete), EventItem (list row, ⋯ Edit / Delete),
│   │   │                          # CalendarEventChip (month cell, all-day lane) + CalendarEventCard (agenda, day overview),
│   │   │                          # EventDetailsDialog (calendar click: details, Edit / Delete)
│   │   ├── hooks/                 # useEvents (upcoming / past), useCalendarEvents (occurrences in a range), create/update/delete
│   │   ├── lib/                   # eventTime (formatSpan, dayLabel, REMIND_OPTIONS, groupOccurrencesByDay, groupByNextDay),
│   │   │                          # eventColors (EVENT_COLORS: solid / chip classes)
│   │   ├── pages/                 # EventsPage (Upcoming grouped by day / Past)
│   │   ├── schemas/               # event.schema
│   │   └── types/                 # event.ts: CalendarEvent, EventOccurrence, EventInput
│   ├── notifications/
│   │   ├── components/            # NotificationCenter (header bell + popover), NotificationWatcher (in-app toasts,
│   │   │                          # mounted in AppLayout), NotificationsSection (Settings → Notifications)
│   │   ├── hooks/                 # useNotifications (inbox, settings, push state, enable/disable, test)
│   │   ├── lib/                   # push (SW registration, subscribe, showLocalNotification), notificationText
│   │   └── types/                 # notification.ts
│   ├── brainstorms/
│   │   ├── components/            # BrainstormCapture (Enter to save), BrainstormItem (inline edit, actions),
│   │   │                          # BrainstormEditor, BrainstormConvertDialogs (→ task / reminder / shopping),
│   │   │                          # BrainstormShoppingDialog, BrainstormReview (reset)
│   │   ├── hooks/                 # useBrainstorms (list, create/update/delete, keep, process, restore, clear)
│   │   ├── lib/                   # brainstormText (suggestFields, groupByCaptureDay, reviewQueue, timeAgo)
│   │   ├── pages/                 # BrainstormsPage
│   │   └── types/                 # brainstorm.ts
│   ├── shopping/
│   │   ├── components/            # ShoppingListCard, ShoppingListFormDialog (name + color), ShoppingQuickAdd (Enter / paste,
│   │   │                          # "buy again" chips), ShoppingItemRow (round checkbox, qty badge, price), ShoppingItemDialog
│   │   ├── hooks/                 # useShopping (lists, list, items CRUD with optimistic toggle / delete, clear bought,
│   │   │                          # uncheck all, suggestions)
│   │   ├── lib/                   # shoppingText (parseItemInput / parseItemsInput, formatQuantity, formatPrice,
│   │   │                          # groupByCategory, normalizeDigits), shoppingColors
│   │   ├── pages/                 # ShoppingListsPage (cards + stats), ShoppingListPage (/shopping/:id)
│   │   ├── schemas/               # shopping.schema (list, item)
│   │   ├── stores/                # shoppingViewStore (group by category, bought section collapsed; persisted)
│   │   └── types/                 # shopping.ts
│   ├── search/
│   │   ├── components/            # GlobalSearch (palette dialog, mounted in AppLayout; Ctrl/⌘ K or "/"),
│   │   │                          # SearchTrigger (header bar on md+, icon on phones), SearchResultRow, HighlightText
│   │   ├── hooks/                 # useGlobalSearch (debounced GET /search, keepPreviousData)
│   │   ├── lib/                   # searchItems (SEARCH_GROUPS, QUICK_LINKS, toSearchItems)
│   │   ├── stores/                # searchStore (open state + recent queries, persisted as `neura-search`)
│   │   └── types/                 # search.ts
│   ├── settings/
│   │   ├── components/            # SettingsSection (layout), AccountSection, ProfileForm, ProfileAvatar,
│   │   │                          # AppearanceSection (theme), SessionSection (sign out)
│   │   ├── hooks/                 # useProfile (GET/PATCH /users/me)
│   │   ├── pages/                 # SettingsPage
│   │   ├── schemas/               # profile.schema
│   │   └── types/                 # user.ts: User
│   └── dashboard/
│       ├── components/            # TodayHeader, DailyBriefing, PriorityTasks, TodayTimeline, HabitsToday (week grid), Upcoming,
│       │                          # GoalsOverview, QuickAccess (both in QuietSection), IntentionsCard ("These days", ChipRow),
│       │                          # LoadError, RowSkeleton
│       ├── hooks/                 # useDashboardAgenda (tasks + events + reminders for 30 days → derived sections, ticking `now`),
│       │                          # useIntentions
│       ├── stores/                # dashboardStore (briefing open, open sections, insights dismissed for a week; persisted)
│       ├── utils/                 # agenda (pure: timeline, priorities, upcoming), briefing (pure: nextStep, insights,
│       │                          # factSummary, dayFingerprint), styles (FOCUS_RING, PRESSABLE, TYPE, CHIP_ROW)
│       ├── types/                 # intention.ts
│       └── pages/                 # DashboardPage (see "Dashboard")
├── components/
│   ├── ui/                        # shadcn/ui primitives: stock, except the restyled button / field / dialog files (see "UI")
│   └── shared/
│       ├── AlertDialog.tsx        # Confirm dialog used for deletes
│       ├── PageHeader.tsx         # Page title block: eyebrow + title + description + actions
│       ├── SectionCard.tsx        # Card with icon/title header and optional "View all" link
│       ├── StatTile.tsx           # Small metric tile (label, value, hint)
│       └── EmptyState.tsx         # Icon + title + description + action (dashed card or `compact`)
├── hooks/use-mobile.ts            # Shared hooks (shadcn alias "@/hooks")
├── hooks/useKeyboardInset.ts      # visualViewport keyboard height (note toolbar, capture bar)
├── hooks/useLanguage.ts           # { language, dir, isRtl, dateLocale, setLanguage }
├── i18n/
│   ├── i18n.ts                    # i18next init, LANGUAGES, setLanguage; sets <html lang dir>, persists `language` in localStorage
│   ├── i18next.d.ts               # Typed keys (resources = typeof en)
│   └── locales/                   # en.ts / fa.ts: shell, settings, auth, common; en/<feature>.ts + fa/<feature>.ts per feature
├── lib/
│   ├── api.ts                     # Axios instance: baseURL = VITE_API_URL + "/api", withCredentials
│   ├── auth-client.ts             # Better Auth client: signIn, signUp, signOut, useSession
│   ├── toast.ts                   # Styled wrapper over sonner: toast.success / error / default
│   └── utils.ts                   # cn() (clsx + tailwind-merge)
├── stores/themeStore.ts           # Global light/dark theme (Zustand)
└── types/color.ts                 # `colors` union shared by task lists and notes
```

### Routes (`app/router.tsx`)

Everything under `/` is wrapped in `ProtectedRoute` + `AppLayout`:

| Path | Page |
|---|---|
| `/` | `DashboardPage` |
| `/tasks` | `TasksPage` |
| `/calendar` | `CalendarPage` |
| `/lists` | `AllListsPage` |
| `/list/:id` | `SingleListPage` |
| `/notes` | `AllNotesPage` |
| `/note/:id` | `NoteEditorPage` (`/note/new` for a new note) |
| `/notes/add`, `/note/:id/edit` | Legacy URLs, redirect / render `NoteEditorPage` |
| `/habits` | `HabitsPage` |
| `/focus` | `FocusTimerPage` (`?task=<id>` names the session after that task) |
| `/goals` | `GoalsPage` |
| `/goal/:id` | `GoalDetailPage` (also used for a sub-goal) |
| `/reminders` | `RemindersPage` |
| `/events` | `EventsPage` |
| `/brainstorms` | `BrainstormsPage` |
| `/shopping` | `ShoppingListsPage` |
| `/shopping/:id` | `ShoppingListPage` |
| `/assistant` | `AssistantPage` |
| `/settings` | `SettingsPage` |

`/login` and `/signup` are wrapped in `GuestRoute`.

### Conventions (follow these when adding or changing code)

**Imports**
- Always use the `@/` alias, which maps to `src/`. Relative imports (`./`, `../`) are not used anywhere, including inside the same folder.
  Example: `import { useTasks } from "@/features/tasks/hooks/useTasks"`.
- The alias is defined in `vite.config.ts`, `tsconfig.json` and `tsconfig.app.json` (`paths`).
- Omit the `.ts`/`.tsx` extension. Keep the extension for CSS imports.
- There are **no barrel `index.ts` files**. Import from the concrete file. This keeps Fast Refresh working and avoids circular imports.

**Where code goes**
- New feature: create `src/features/<feature-name>/` with only the subfolders it needs (`components/`, `hooks/`, `pages/`, `schemas/`, `stores/`, `types/`, `utils/` or `lib/`). Register its pages in `app/router.tsx` and add a menu item in `layouts/SidebarNav.tsx` if needed.
- Code used by a single feature belongs inside that feature. Move it to `components/shared`, `lib`, `hooks` or `types` only when two or more features need it.
- Features should not import from each other. Allowed exceptions:
  - `dashboard` imports from all features
  - `layouts/SidebarNav` imports from `tasks`; `layouts/CaptureBar` uses `assistant` (capture hooks, `CaptureReview`, `useAssistant`); `layouts/MobileDock` uses `tasks` and `brainstorms` hooks
  - `assistant/hooks/useMentionItems` uses the `tasks`, `habits`, `goals`, `notes`, `reminders` and `brainstorms` list hooks for "/" mentions; `AssistantPage` opens tasks in place (`TaskDetail`, `useTask`); `HistorySheet` uses `events/lib/eventTime`
  - `layouts/UserProfileMenu` and `settings/SessionSection` use `forgetDailyBriefing` (assistant) on sign-out
  - `focus` uses `tasks` (the task it was started from) and `habits` (`WeeklyOverviewChart`)
  - `goals` uses `reminders` (`ReminderList`, `ReminderFormDialog`, `formatWhen`)
  - `events` uses `reminders/lib/reminderTime` (repeat labels, `describeRepeat`, `combineDateTime`, `userTimeZone`); `tasks` calendar (`CalendarPage`, month / week / day views, `CalendarDaySheet`) uses `events` (chips, cards, `EventFormDialog`, `EventDetailsDialog`, `useCalendarEvents`)
  - `tasks/TaskDetail` and `notes/NoteEditor` use `reminders/ReminderFormDialog` ("Remind me")
  - `tasks/TaskDetail` and `tasks/pages/SingleListPage` use `notes/components/links/LinkedNotesSection` (notes linked to the task / list)
  - `brainstorms` uses `tasks` (`TaskForm`, `useCreateTask`), `reminders/ReminderFormDialog` (`onSaved`) and `shopping` (`useShoppingLists`, `useCreateShoppingList`, `useAddItemsToList`, `parseItemsInput`) to convert items
  - `search` uses `tasks` (`TaskDetail` in controlled mode via `open`/`onOpenChange`, `useTask`) to open a task result in place
  - `notifications` uses `reminders` (complete / snooze hooks, `Reminder` type), `tasks` (`useToggleTask`, `PRIORITY_STYLES`) and `settings/SettingsSection`; `settings` renders `NotificationsSection`; `focus/notify` and the sign-out handlers use `notifications/lib/push`

**Naming**
- Components and pages: PascalCase files that match the component name. Pages end in `Page` (`TasksPage.tsx`).
- Hooks: `useXxx.ts`. Stores: `xxxStore.ts` exporting `useXxxStore`. Zod schemas: `xxx.schema.ts`.
- Types: lowercase singular file in the feature's `types/` folder (`task.ts`, `note.ts`, `habit.ts`).
- Sub-folders inside `components/` are lowercase/kebab-case (`lists/`, `task-list/`, `timer/`, `sessions/`).

**Data and state**
- All server data goes through TanStack Query hooks in `features/<x>/hooks/`, using the shared `api` Axios instance.
  - Query keys start with the resource name (`["habits", view, date]`, `["tasks"]`, …).
  - Mutations invalidate those keys in `onSuccess`. Some toggles, such as habit entries, are optimistic.
- Zustand holds **UI-only state** (filters, search, the running timer, theme). It never duplicates server data, with one exception: `tasksStore.lists` mirrors the lists for the sidebar.
- Feedback to the user: use `toast` from `@/lib/toast`, not `sonner` directly.
- Forms: react-hook-form + `zodResolver` with the schema in the feature's `schemas/` folder.
- Auth: `useSession()` from `@/lib/auth-client`. Requests send the session cookie (`withCredentials`).

**UI**
- Use the shadcn primitives from `@/components/ui/*` and the `cn()` helper.
- Pages share one visual language (modeled on Habits): `PageHeader` at the top, `StatTile` rows for numbers, `SectionCard` / `rounded-xl border border-border bg-card` for panels, `EmptyState` for empty lists, and `animate-pulse` skeletons instead of full-screen loaders. The primary page action is `Button size="sm"` with a leading `Plus` icon ("New task", "New list", "New habit"). Tasks, Dashboard and Settings no longer use the older `.glass` class.
- **Buttons and fields are styled once, in the primitives**: `button.tsx`, `input.tsx`, `textarea.tsx`, `select.tsx` (`SelectTrigger`), `input-group.tsx`, `dialog.tsx`, `sheet.tsx` and `checkbox.tsx` (sets `data-celebrate` when ticked by hand, for the tick animation in `index.css`) are deliberately customised (the rest of `components/ui` stays stock). Shape language: buttons are **pills** (`rounded-full`, compact, 13px text), fields are `rounded-xl`, dialogs `rounded-2xl`, phone sheets `rounded-t-3xl`. Don't override a Button's height, radius or text size per page (`h-7`, `rounded-md`, `text-xs` spans); pick a `size` instead:
  - Buttons sit one step below fields: `xs` / `icon-xs` = h-6, `sm` / `icon-sm` = h-7 (page actions, toolbars), `default` / `icon` = h-8 (dialog footers), `lg` / `icon-lg` = h-9 (= `Input`, `SelectTrigger`; use it next to an input). Icons inside size themselves (`<Plus /> New task`).
  - Variants: `default`, `outline` (secondary actions, Cancel), `ghost` (toolbars), `destructive` (the confirm of a delete), `destructive-soft` (a secondary delete / discard, e.g. the Delete on the left of an edit footer), `secondary`, `link`.
  - A hand-made field (a tag box, a bare `<textarea>`) copies the field surface: `rounded-xl border border-input bg-card shadow-xs hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 dark:bg-input/20`.
  - Validation messages: `<p className="mt-1.5 text-xs font-medium text-destructive">`.
- **Modal footers** are a row under a hairline (`border-t border-border/70`, no tint): `ModalActions` / `ModalFooter` in `ResponsiveModal`, or `DialogFooter` in a plain `Dialog` (it bleeds to the dialog's edges, so put it last in `DialogContent`). Order: optional `leading` / `sm:me-auto` action on the left, then **Cancel (`outline`) → primary** on the right; on phones the buttons fill the width at h-9.
- Add new primitives with the shadcn CLI. `components.json` aliases: `@/components`, `@/components/ui`, `@/lib`, `@/lib/utils`, `@/hooks`.
- Light/dark theming is done with CSS variables in `index.css`.
- **Colour roles:** `primary` (natural warm charcoal; off-white in dark) is the one accent and only for actions (main button, ticks, progress, active item, focus); `text-primary` reads the darker `--primary-ink`. The `--pastel-*` tokens (`bg-pastel-mint text-pastel-mint-foreground`, …) are identity only: tags, habit / list colours. Section icons (sidebar, `PageHeader`'s `FeatureMark`, picked by route) come from `lib/features.ts` (`FEATURES`) and are one neutral colour, as is the `EmptyState` tile; no per-section tints. `--signal` (violet) is Neura's own colour: its mark and "used in this answer", nothing else. `--success` / `--warning` / `--info` are for a status that means it.

**API field naming**
- The frontend sends snake_case fields for tasks (`due_date`, `list_id`). The API maps them to Prisma camelCase (`dueDate`, `listId`).
- Check the route handler before adding new fields.

**Dates**
- Turn a local `Date` into a `"yyyy-MM-dd"` string with `format(date, "yyyy-MM-dd")` from date-fns, never `toISOString().split("T")[0]`. In zones ahead of UTC (for example Iran, UTC+3:30), `toISOString()` moves local midnight to the previous day.

### Sort and manual order

- `TaskSortMenu` (a dropdown next to the filters on the Tasks page and the single-list page) picks `tasksStore.viewMode`, persisted: **Due date** (`sorted`), **Date groups** (`grouped`), **Custom** (`custom`).
- `custom` puts every open task in one section, "My order", sorted by `Task.position`; completed tasks stay in their own collapsed section and are never draggable.
- Dragging only starts from the `GripVertical` handle at the left of a row (hidden until hover on sm+, always visible on touch), so clicking a task still opens it. `SortableTaskList` owns the dnd-kit wiring and shows the new order optimistically until the server answers.
- `PATCH /tasks/reorder` takes the ids the client shows, top to bottom. `reorderTasks` in `tasks.service.ts` gives those tasks the slots they already occupy in the user's full order, so tasks hidden by the current page, a search or a tag filter keep their place, then renumbers everyone from 1 with one raw `UPDATE` (raw, so `updatedAt` stays put for `rollRepeat`).
- `position` is `0` for a task that was never placed by hand, so new tasks sort first, by due date among themselves. That also means an untouched workspace shows the same order under Custom and Due date.

### Tags

- A task has any number of tags (`Task.tags`). Tags are managed from the `TagPicker` popover (type to search, Enter creates with the chosen color, "Manage tags" opens `TagManagerDialog`).
- The Tasks and single-list pages filter **client-side** with `filterTasksByTags` using `tasksStore.tagFilter` (cleared when the page unmounts, like the search) and `tagMatch` (`any` / `all`, persisted).
- `TaskDetail` edits tags in place through `PATCH /tasks/:id/tags`, never the full `PUT`.

### Due time

- A task's deadline time is optional: `Task.dueTime` (`"HH:mm"`, frontend `due_time`) sits next to the date-only `dueDate`, so tasks without a time (and every older task) stay "all day".
- `POST`/`PUT /tasks` accept `due_time` (omitted = unchanged, `null` = all day, 400 if not `HH:mm`); clearing `due_date` always clears it. The goal task endpoints don't edit it but clear it with the date.
- Stored as 24h `"HH:mm"`, always **shown** 12h via `formatDueTime` ("8:30 PM").
- `TaskForm` (Due date | Time side by side on sm+, stacked on phones) uses `DueTimePicker`: one plain text field, no popover. Type "930", "14:30", "2:30 pm", Persian digits, "ب.ظ" / "صبح" (`parseTimeInput`; a bare number is 24h). It applies on Enter / blur and snaps to 5 minutes (`snapTime`). A hint line under the field shows "Due by 8:30 PM" or what to try. Empty or × = all day, Esc reverts. Typing "tomorrow 8pm" in the date field fills the time too.
- Helpers in `tasks/utils/dueDate.ts`: `parseTimeInput`, `snapTime`, `formatDueTime`, `to12h` / `from12h`, `dueDay`, `dueAt`, `isPastDue` (a timed task is overdue once its time passes, an all-day one after its day), `compareDueTime` (timed before all-day within a day). `isTaskOverdue`, `getDueInfo` ("Today · 2:30 PM") and the calendar ordering use them; Tasks page sections stay day-based.

### Repeating tasks

- A task can repeat like a reminder: `repeat` (none / daily / weekly / monthly / yearly), every N (`repeat_interval`), weekdays for weekly (`repeat_weekdays`, 0 = Sun), optional end day (`repeat_until`). It needs a due date: picking a repeat in `TaskForm` (`TaskRepeatPicker`) without one sets today, and clearing the date clears the rule.
- Completing a repeating task (`setTaskCompleted` → `rollRepeat` in `tasks.service.ts`) keeps it as a done task and creates the **next occurrence** (same title, description, priority, list, goal, tags, time, subtasks reset), which takes over the rule. The next day comes after the current due day but never before today, so a missed daily task comes back once, today, not as a backlog. Steps count from `repeatStart`, so "monthly on the 31st" doesn't drift.
- Un-completing it right after takes the rule back and deletes the new occurrence, only if nobody touched it (`repeatFromId`). The toggle answers with `next` and the web toasts "Next …". The assistant's `update_task` / `bulk_update_tasks` roll the same way.
- Helpers: `tasks/utils/taskRepeat.ts` (`describeTaskRepeat`, labels). Rows and `TaskDetail` show the rule with a `Repeat` icon.

### Calendar (`/calendar`)

`pages/CalendarPage` shows tasks (by due date) and events in a **Month**, **Week** or **Day** view. The chosen view is stored in `useCalendarStore` (persisted in localStorage as `neura-calendar-view`).

- **Data:** `useCalendarTasks(range)` uses `useQueries` to fetch `GET /tasks/calendar?year=&month=` once for each month the visible range touches (up to 3). Results are mapped with `mapTask` and merged. The query keys are `["tasks", "calendar", year, month]`, so every task mutation (which invalidates `["tasks"]`) refreshes the calendar. Events come from `useCalendarEvents(range)`.
- **Logic** (pure functions):
  - `utils/calendar.ts`: `getVisibleRange` / `shiftCursor` / `formatRangeTitle` (month / week / day; weeks start on the user's day, see "Week start"), `groupTasksByDay` (open first, timed by time, then priority, then title), `isTaskOverdue`, `getCalendarStats`, `relativeDayLabel` ("Tomorrow", "In 3 days"), and `PRIORITY_STYLES`: the single source of priority colors (high = rose, medium = amber, low = sky; `dot`, `bar`, `badge`, label).
  - `utils/timeGrid.ts`: `HOUR_HEIGHT`, `coversWholeDay` (all-day, or a timed event running through the whole day), `timedItemsForDay` (timed events clipped to the day + tasks with `due_time` as 30-minute blocks), `layoutItems` (overlapping blocks side by side).
- **Clicks, the same in every view:** a task (chip, block, card) opens `TaskDetail` (controlled, read from the live data); an event opens `EventDetailsDialog` (time, repeat, place, reminder, notes; Edit → `EventFormDialog`, Delete); a day (cell, day header, "+N more") opens `CalendarDaySheet`.
- **`CalendarDaySheet`** (drawer on desktop, bottom sheet on phones) renders `DayOverview`: summary tiles (events, open tasks, done or overdue) + progress bar, then **All day** events, **Schedule** (timed events and timed tasks in order, with a "Now" line today) and **Anytime** tasks (with checkboxes). Footer: Day view, + Task, + Event.
- **Month view** (`CalendarMonthView`): cells are divs (the chips inside are buttons; the day number is the keyboard target). Phones (< sm): count badge (open tasks; red if overdue, green ✓ when all done), priority bar, event dots. sm+: `CalendarEventChip` / `CalendarTaskChip` rows (2 on sm/md, 3 on lg, then "+N more").
- **Week view** (`CalendarWeekView`): md+ = `CalendarTimeGrid` with 7 columns (day headers, all-day lane with all-day events + untimed tasks, hourly grid, red now line, opens scrolled to the working day). Phones = stacked agenda, one card per day with add buttons.
- **Day view** (`CalendarDayView`): `CalendarTimeGrid` for one day + `DayOverview` panel (beside it on lg+, above it below lg).
- Clicking an empty slot in the time grid creates an event at that half hour (`EventFormDialog` `defaults.start`).
- **Header** (`CalendarHeader`): event and task stats for the period (the month itself in Month view), priority legend, the view toggle and navigation.
- **Keyboard shortcuts:** `←`/`→` move to the previous/next period, `T` jumps to today, `M`/`W`/`D` switch views. Shortcuts are ignored while typing in a field or while a dialog is open.

### Goals and reminders

- **Goals** (`/goals`, `/goal/:id`) have a period (week / month / quarter / 6 months / year / custom) with start and end days, and a measure:
  - `numeric`: `(current − start) / (target − start)`; works for decreasing targets
  - `milestone`: average of the sub-goals (a sub-goal counts 100 once completed)
  - `task`: completed / linked tasks, including the sub-goals' tasks
  - `manual`: self-assessed 0–100

  Progress, `pace` (vs. elapsed time) and `needsReview` are computed by the API. Reaching 100% never completes a goal automatically.
- A **sub-goal** is a `Goal` with `parentId` (one level only). It uses the same endpoints.
- **Status** is `active` / `paused` / `completed` / `cancelled`. Archiving is separate (`archivedAt`). A passed deadline is not a failure: an active goal past its end shows "Needs review" (amber) with Complete / Extend / Cancel.
- **Reminders** (`/reminders`) are standalone and can link to one goal / sub-goal, task or note.
  - Repeat: none / daily / weekly (with weekdays) / monthly / yearly, every N, optional end.
  - Times are stored in UTC with the user's IANA `timeZone`. `nextOccurrence` (`reminders.utils.ts`) keeps the wall-clock time and counts from `startAt`.
  - Snoozing moves `nextAt` only. Completing a recurring reminder logs it (`ReminderLog`) and moves to the next occurrence after now.
  - Reminders are a list (Overdue / Today / … / Snoozed / Done) and also notify (see "Notifications").
- **Goal ↔ reminder sync** (`goals.service.ts`):
  - Goal presets create `origin: goal_auto` reminders (weekly review, monthly check-in, deadline).
  - Pause / complete / cancel / archive pause the goal's reminders with `suspendedBy: "goal"`. On complete / cancel the user picks manual ones to keep.
  - Resume / reopen restores only those (not the reminders of completed sub-goals).
  - Extending moves the deadline reminder and the series that ran until the old end.
  - Deleting removes auto reminders and deletes or detaches the manual ones.
- **Goal tasks on the Tasks page:** a task linked to a goal shows a `TaskGoalBadge` (a link to the goal). The "Goals" toggle (`tasksStore.hideGoalTasks`, persisted) hides those tasks. On the goal page, the "Goal only / In Tasks" toggle next to the add input and the row menu control `showInTasks`. Each task on the goal page can also be edited (`GoalTaskDialog`; click the title or use the menu) and deleted. These go through the goal endpoints above, which only accept tasks of that goal or its sub-goals, not through `PUT /tasks/:id`, which replaces every field.
  - Reminders not linked to the goal are never touched.

### Events (`/events`)

- An event is something with a time (and often a place) that isn't "done", it just passes: a doctor's visit, an interview, coffee with a friend. Tasks are things to do (a due time is a deadline and turns overdue); reminders are a single moment. Events are neither.
- Fields: title, start / end (`startAt` / `endAt`, UTC + IANA `timeZone`), `allDay` (start = local midnight, end = the midnight after the last day, exclusive; can span days), location, notes, color, repeat (same rule as reminders: `repeat` / `interval` / `weekdays` / `repeatUntil`, steps counted from `startAt` by `nextOccurrence`), `remindMinutes` (push N minutes before each occurrence, max 1 day; null = none).
- A repeating event is one row; occurrences are computed (`events.utils.ts`: `occurrenceStarts`, `currentOrNext`). Edit and delete always apply to the **whole series** (no per-occurrence exceptions yet).
- `/events` page: Upcoming (each event once, at the occurrence that's on now or next, grouped by day; "Now" badge while it's on) and Past (over, latest first). Row click or ⋯ → edit; ⋯ → delete (confirm).
- Calendar: events come from `GET /events/calendar?from=&to=` (key `["events", "calendar", from, to]`) and show before tasks: tinted chips in month cells (dots on phones), blocks in the week / day time grid, cards in the day overview. Clicking an event opens `EventDetailsDialog` (Edit → `EventFormDialog`).
- Editing sends the schedule fields only when they changed, so renaming an event doesn't re-arm a reminder that already went out.
- Assistant: area `events` (`list_events`, `create_event`, `update_event`, `delete_event`; local `date` / `time`, no `time` = all day, default 1 hour and a 30-minute reminder). The prompt tells it that an appointment is an event, not a task or reminder; the workspace snapshot lists the next 7 days' events.
- Push: `dispatchEvents` (in `notifications.dispatch.ts`) claims an event by moving `notifyAt` on to the next occurrence's push time (`updateMany` where `notifyAt` is unchanged), then sends ("In 15 min · 17:30 · place", `kind: "event"`, opens `/events`). It respects the `reminders` notification setting and drops a push more than 15 minutes after the start. With a Neura tab in front the SW forwards the text and `NotificationWatcher` toasts it.

### Notifications

Two layers; the second is optional per device.
- **In-app** (always on): `NotificationWatcher` polls `GET /notifications/inbox?today=` every 60 s (and after any successful mutation / a service worker message) and shows a persistent toast for each newly due reminder with Done / Snooze 10m. Announced reminders are remembered in localStorage as `id@nextAt`, so a snooze or the next occurrence toasts again. The header bell (`NotificationCenter`) lists due reminders, tasks due today and overdue tasks.
- **Web Push** (app closed; Android / desktop Chromium; iOS not targeted):
  - `public/sw.js` handles only `push` and `notificationclick`. It has **no fetch handler and caches nothing**, uses `skipWaiting` + `clients.claim`, and is registered with `updateViaCache: "none"` and `?api=<VITE_API_URL>`. Never add caching to it.
  - When a Neura tab is focused, the SW skips the system notification and messages the tab instead (the in-app toast shows it).
  - Permission is only requested from a click (bell CTA or Settings → Notifications). Sign-out deletes the server-side subscription but keeps the browser one; `syncSubscription` re-registers it on the next sign-in.
  - Buttons on a push (Done / Snooze / Mark done) POST a signed **action token** to the public `POST /api/notifications/action` (no cookie in the SW). Reminder tokens carry the occurrence's `nextAt`, so a stale button does nothing.
- **Server** (`modules/notifications`): `notifications.dispatch.ts` runs every 30 s in-process (`startNotificationScheduler` in `index.ts`) and via the optional cron endpoint. Every send is claimed atomically first (`Reminder.firedAt = nextAt`; `NotificationSettings.digestSentOn` / `nudgeSentOn` = local day), so nothing is pushed twice.
  - Reminders: active, `nextAt` within the last 6 h, not yet fired.
  - Morning brief (`taskDigestHour`, default 9) = open tasks due today + overdue; evening nudge (`taskNudgeHour`, default 19) = today's still-open tasks. Hours are in `NotificationSettings.timeZone`; a missed brief is still sent within 3 h, and nothing is sent when nothing is due.

### Quick capture (the "second brain" entry point)

- One place for everything: `layouts/CaptureBar` (bottom of every page; sticky above the dock on phones, the dock hides while typing and the bar rides on the keyboard) and the **Capture** mode of the assistant composer (Ask | Capture toggle).
- Flow: text → `POST /capture/parse` (**one** small AI call, no tools, JSON mode, `gpt-oss-20b` first) → editable cards (`CaptureReview`): change the kind (task / event / reminder / shopping / idea / note), title, date, time, place, products, list → **Save** → `POST /capture/commit`, which runs the assistant's create tools with **no AI call**. One failing item stays with its error; the rest are saved.
- Kinds: appointment → event; things to buy → shopping (picks an existing list); "remind me" → reminder; ideas → brainstorm; info to keep → note; anything else → task. Read / watch later, meals and bills are tasks tagged "Read later" / "Meal" / "Bills" (tag created on first use).
- Questions skip the parse call when `looksLikeQuestion` matches (client regex); otherwise the model can answer `{ ask: true }`. Both go to the chat (`/assistant`). "Ask instead" on the cards does the same.
- In the chat (`POST /assistant/capture`), a capture is an assistant message with `capture: { status, items, saved }`, stored with the conversation; later turns see it as a one-line summary of what was saved.
- The chat assistant also files bare notes-to-self directly (prompt rule), without the review step.

### Brainstorms (`/brainstorms`)

A quick-capture inbox: "your brain is for having ideas, not holding them".
- **Capture:** type and press Enter (Shift+Enter = new line); focus stays for the next thought. `N` focuses the box.
- **Inbox:** grouped Today / Yesterday / Earlier this week / Older. Click the text to edit inline. Row actions: Task, Remind, Shop, Done (let go, with Undo), Delete (confirm).
- **Convert:** `BrainstormConvertDialogs` prefills `TaskForm` / `ReminderFormDialog` with `suggestFields` (first line = title, rest = description, clipped to each form's limits). After the task / reminder is created, `POST /brainstorms/:id/process` records it and the item leaves the inbox.
- **→ Shopping** (`BrainstormShoppingDialog`): pick a list (one that sounds like groceries is preselected) or name a new one; the text is split into items with `parseItemsInput` (lines / commas, quantities) and previewed as chips. Then `process` with `shopping_list_id` (`convertedTo: "shopping"`, the Sorted chip links to the list). The review (reset) still offers only task / reminder.
- **Reset** (`BrainstormReview`, inline on the page): **daily** = items with `reviewedAt` null (new since the last reset), **weekly** = the whole inbox. One item at a time, oldest first, from a snapshot: T task, R reminder, K keep (sets `reviewedAt`), D done, E edit, ←/→ move, Delete.
- **Sorted** tab: processed items with what they became; Back to inbox, Delete, Clear history.

### Shopping lists (`/shopping`)

- Separate from tasks on purpose: items are never due or overdue and don't touch the calendar, briefs or stats.
- A user has lists ("Groceries", "Shoes"; name + color). An item has name, optional quantity + unit, category (aisle), estimated line price (no currency) and note; `checked` / `checkedAt`.
- **Quick add** (`ShoppingQuickAdd`, `N` focuses it): Enter adds; commas or pasted lines add several. `parseItemInput` reads a quantity / unit at either end ("2 kg apples", "apples 2kg", "milk x2", "۳ عدد نان"); a bare trailing number stays in the name ("Air Max 90"). An item bought before keeps its last category. "Buy again" chips come from `GET /shopping/suggestions`.
- `POST /lists/:id/items` merges: an open item with the same name (any case) grows its quantity instead of duplicating; a crossed-off one comes back.
- List page: open items (grouped by category when any has one, toggle in ⋯), then "In the cart" (latest first, collapsible). ⋯: Shop again (uncheck all), Clear bought items, Delete list. Toggle / delete / clear are optimistic.
- Assistant area `shopping` (`list_shopping`, `add_shopping_items` by `listId` or `listName`, creating the list if missing, `update_shopping_item`, `delete_shopping_item`); the snapshot lists the lists with what's left to buy. Global search has a `shopping` group (items, also matched by list name).

### Global search

- `GlobalSearch` is a command palette: full-screen on phones, a floating panel near the top on sm+. Opened from the header (`SearchTrigger`), Ctrl/⌘ K anywhere, or `/` when not typing.
- Empty query: recent searches + "Jump to" page links. From 2 characters: results grouped by type with filter chips (Tab cycles them), ↑/↓ + Enter, matches highlighted.
- Task results open `TaskDetail` in place; the rest navigate (goal / note / list to their page; reminders, habits, brainstorms to their list page).
- Notes are matched on their text, not the HTML (inline images are base64), via `htmlToText`.

### Week start (Settings → Calendar)

- `User.weekStartsOn` (6 = Saturday, 0 = Sunday, 1 = Monday, default Monday), edited via `PATCH /users/me`.
- Frontend: read it with `useWeekStartsOn()` from `@/hooks/useWeekStartsOn` (shares the `["profile"]` cache); helpers in `@/lib/weekStart` (`WEEK_START_OPTIONS`, `getWeekdayLabels`). Never hard-code `weekStartsOn: 1`.
- Used by the calendar (`getVisibleRange`), habits (week/month/year grids; `useHabits` sends it as `weekStartsOn` query param and includes it in the key) and the dashboard "this week" bucket.
- API: `GET /habits?weekStartsOn=` (validated with `isWeekStartsOn` from `utils/date.ts`, falls back to Monday).

### Note folders and links

- A note can be in one **folder** (`NoteFolder`, one level, unique name per user) and linked to one **goal**, one **task** and one **task list** (project). A folder can itself be linked to a goal; the goal page then lists the folder with its notes.
- Both directions work: the editor's `NoteLinksBar` (chips under the title) and the card's ⋯ menu set folder / goal / task / list through `PATCH /notes/:id/links`; the goal page links notes or whole folders through the goal link endpoints; `TaskDetail` and the list page show `LinkedNotesSection` (link existing, "New" → `/note/new?task=` / `?list=`).
- The note color is only visual (a strip on the card, a dot in the editor); its name is never shown.
- `/note/new?folder=&goal=&task=&list=` pre-fills the links; a new note sends them with its first autosave POST (`getCreateLinks`). Links never go through `PUT /notes/:id`, so autosave can't undo a link changed elsewhere.
- Notes page: folder chips (All / Unfiled / folders) kept in `?folder=`; deleting a folder keeps its notes (unfiled) unless "Delete notes too".

### Notes editor (`/note/:id`)

- There is no view/edit split or form: opening a note puts you straight into a full-page editor (title + TipTap body).
- **Autosave** (`useNoteAutosave`): debounced 800 ms, saves never overlap, flushes on unmount / tab hide / Ctrl+S. The first save of `/note/new` POSTs and the URL is replaced with `/note/:id` without remounting the editor (`NoteEditorPage` keeps the same `key`). An empty title is saved as the body's first line, or "Untitled".
- **Toolbar**: TipTap v3 doesn't re-render on transactions, so `NoteToolbar` reads state through `useEditorState`. Buttons call `preventDefault` on mousedown so the mobile keyboard stays open.
- Images are downscaled (max 1600px, WebP/JPEG) and stored inline as data URLs; the API's JSON limit is 10 MB for this.
- **Toggle blocks** (`@tiptap/extension-details`, `persist: true`, so open / closed is saved). **Code blocks** use `@tiptap/extension-code-block-lowlight` (StarterKit's `codeBlock` is off) with a React node view for the language picker and copy; hljs colors are in `index.css`.
- **Link cards** (`linkEmbed` node): pasting a recognized URL (YouTube, X, Instagram, TikTok, GitHub, Spotify, …; see `linkProviders.ts`) on an empty line, or the toolbar's card button, inserts a card showing the provider and kind ("YouTube · Video", "X · Post"). YouTube / Vimeo / Aparat play inline after a click. Titles / authors / tweet text come once from `GET /notes/unfurl` (only fixed oEmbed endpoints are called) and are stored as `data-*` attributes; saved HTML keeps a plain `<a>` inside.
- Each paragraph uses `unicode-bidi: plaintext`, so Persian and English lines get their own direction. Editor styles live under `.note-prose` in `index.css`.

### Languages and RTL (Settings → Language)

- English (default) and Persian. The choice is per device, in localStorage (`language`), like the theme. Auth screens have their own switch.
- `src/i18n/i18n.ts` inits i18next synchronously (bundled resources) and keeps `<html lang dir>` in sync. Persian = `dir="rtl"` and the Vazirmatn font (`html:lang(fa)` in `index.css`).
- **Text:** `const { t } = useTranslation()` and `t("settings.profile.title")`. Keys are typed: add a key to the English file **and** its Persian twin (tsc fails otherwise). Each feature has `locales/en/<feature>.ts` and `locales/fa/<feature>.ts` (typed as `typeof en`), registered in `en.ts` / `fa.ts`; shared words (Cancel, Delete, colors, AM/PM) are under `common`. Plurals use `_one` / `_other` and `t(key, { count })`.
- **Module-level labels** (option arrays, `PRIORITY_STYLES`, `STATUS_STYLES`, …) are getters (`get label() { return i18n.t("…"); }`), so call sites stay `x.label` and follow the current language. Never compute a translated string at import time. Outside React (toasts in hooks, zod schemas) use `i18n.t` from `@/i18n/i18n`; zod messages are functions (`{ error: () => i18n.t("validation.x") }`) so they are translated when validation runs. Sentences with markup use `<Trans>`. Keep "Neura" in Latin.
- **Dates:** `i18n.ts` calls date-fns `setDefaultOptions({ locale })` on every language change, so plain `format()` already prints Persian month / day names (full month names; `weekStartsOn` stays 0 by default, always pass the user's week start). Weekday names by index: `weekdayName(day)` / `weekdayMin(day)` in `@/lib/weekStart`. Don't use `toLocaleString`. Due times show `ق.ظ / ب.ظ` via `formatDueTime`.
- **RTL layout:** use logical Tailwind classes only: `ms-/me-`, `ps-/pe-`, `start-/end-`, `text-start/end`, `rounded-s/e`, `border-s/e` (never `ml/mr/pl/pr/left/right/text-left`, except `left-1/2` centring). Radix reads the direction from `Direction.DirectionProvider` in `App.tsx`; the sidebar, side sheets and toasts switch sides with `useLanguage().isRtl`. Directional lucide icons (chevron/arrow left/right, corner-down-left, panel-left) are mirrored by one rule in `index.css`, so don't swap icons per direction. Use `rtl:` for transforms (`translate-x`, rotations of mirrored icons). User text keeps `dir="auto"`.
- **Coverage:** the whole web app is translated. Still English: API error messages and Web Push texts (built on the server, which doesn't know the language), and stored values like task / goal titles. The assistant gets `language` in its request and answers in Persian when the UI is Persian.
- **Shortcuts:** in RTL the ←/→ period shortcuts (calendar, habits) are swapped, so the arrow points at the button it triggers.

### Known pre-existing issues (not regressions)

- `tsc` and ESLint are clean (0 errors, 0 warnings); keep them that way. Forms whose zod schema transforms values use `useForm<XInput, unknown, XValues>` (`z.input` / `z.output`). `react-refresh/only-export-components` is off for `src/components/ui/**` so the shadcn files stay stock.
- The production bundle is a single chunk of about 2.2 MB. There is no code-splitting yet.

---

## Backend (`neura-api`)

### Stack

- **Server:** Express 5, TypeScript (CommonJS), `ts-node-dev` in development
- **Database:** Prisma 6 + PostgreSQL (Neon)
- **Auth:** Better Auth (email + password, cookie sessions)
- **AI:** Groq Chat Completions (OpenAI-compatible) with tool calling

The README still says "Google Gemini", but the code now uses **Groq**.

### Architecture: modules with routes → controller → service

The backend is organized **by module** (one folder per resource), mirroring the frontend's features. Each module uses three layers:

| Layer | File | Responsibility |
|---|---|---|
| Routes | `xxx.routes.ts` | Paths + HTTP methods only. Maps each route to a controller function. |
| Controller | `xxx.controller.ts` | HTTP concerns: reads `req.params` / `req.query` / `req.body`, validates input, picks the status code, sends the response. |
| Service | `xxx.service.ts` | Business logic and **all Prisma queries**. Knows nothing about Express (`req`/`res`). Throws `HttpError` (e.g. `notFound("Task not found")`) for expected failures. |

Shared infrastructure lives outside `modules/`: `config/`, `lib/`, `middleware/`, `utils/` and `types/`.

### Directory structure (`neura-api`)

```
neura-api/
├── prisma/schema.prisma            # Data model (see below)
├── prisma.config.ts
└── src/
    ├── index.ts                    # Entry: loads env, starts the server (app.listen)
    ├── app.ts                      # Express app: trust proxy, Helmet, CORS, JSON body, /api rate limit, route mounting, 404 + error handler
    ├── config/
    │   └── env.ts                  # The ONLY place that reads process.env (loads dotenv); exports `env`, `allowedOrigins`
    ├── lib/                        # Clients for external systems
    │   ├── prisma.ts               # Prisma client singleton
    │   ├── auth.ts                 # Better Auth instance (prismaAdapter, email+password, trustedOrigins, cookie attrs)
    │   ├── web-push.ts             # VAPID setup, sendPush (→ "sent" | "gone" | "failed"), pushEnabled
    │   └── groq.ts                 # Groq + OpenRouter client: model pool (OpenRouter last), rate-limit fallback/cooldown,
    │                               # runAssistantTurn (tool loop), runJsonCompletion (one-shot JSON), AssistantBusyError
    ├── middleware/
    │   ├── require-auth.ts         # Checks the Better Auth session, sets req.userId, else 401 { error: "Unauthorized" }
    │   ├── rate-limit.ts           # express-rate-limit limiters (see "Security"), 429 { error, message, retryAfterSec }
    │   └── error-handler.ts        # notFoundHandler (404 JSON) + errorHandler (HttpError / Prisma P2025 → 404 / else 500)
    ├── utils/
    │   ├── http-error.ts           # HttpError(status, message), notFound(message)
    │   ├── validate.ts             # parse(schema, data) → 400 on the first zod issue; shared field schemas
    │   └── date.ts                 # dayKey(date) → "yyyy-MM-dd"
    ├── types/
    │   └── express.d.ts            # Augments Express.Request with `userId?: string`
    └── modules/
        ├── auth/
        │   └── auth.routes.ts      # /api/auth/* → Better Auth handler (no controller/service)
        ├── tasks/
        │   ├── tasks.routes.ts     # All /api/tasks routes, including lists and subtasks (order matters, see below)
        │   ├── tasks.controller.ts / tasks.service.ts        # Tasks + calendar; assertTaskOwner()
        │   ├── lists.controller.ts / lists.service.ts        # Task lists
        │   ├── subtasks.controller.ts / subtasks.service.ts  # Subtasks (always check parent-task ownership first)
        │   └── tags.controller.ts / tags.service.ts          # Task tags; ownedTagIds() filters client tag ids
        ├── notes/
        │   ├── notes.routes.ts / notes.controller.ts / notes.service.ts  # notes, links, folders
        │   └── notes.unfurl.ts     # oEmbed link previews (YouTube, X, Vimeo, Spotify, SoundCloud), in-memory cache
        ├── habits/
        │   ├── habits.routes.ts / habits.controller.ts / habits.service.ts  # CRUD, entry toggle, overview + auto-archive
        │   └── habits.utils.ts     # Pure helpers: habitDueDate, getRange, shiftRange, groupEntriesByHabit,
        │                           # habitPeriodStats, toPercent, currentStreak (also used by assistant)
        ├── focus-sessions/
        │   └── focus-sessions.routes.ts / .controller.ts / .service.ts  # VALID_TAGS, isValidTag, stats
        ├── users/
        │   └── users.routes.ts / users.controller.ts / users.service.ts # Profile (/me)
        ├── goals/
        │   ├── goals.routes.ts / goals.controller.ts / goals.service.ts  # CRUD, lifecycle + reminder sync, progress, links
        │   └── goals.utils.ts      # periodRange, goalProgress, goalPace, auto-reminder titles
        ├── notifications/
        │   ├── notifications.routes.ts / .controller.ts / .service.ts  # subscription, settings, inbox, test, actions
        │   ├── notifications.public.routes.ts  # /action (signed token) + /dispatch (x-cron-secret), no session
        │   ├── notifications.dispatch.ts       # dispatchDue (reminders + task briefs), startNotificationScheduler
        │   └── notifications.utils.ts          # action tokens (HMAC), push payload type, notification copy
        ├── intentions/
        │   └── intentions.routes.ts / .controller.ts / .service.ts  # "These days" dashboard focuses (CRUD, max 8)
        ├── shopping/
        │   └── shopping.routes.ts / .controller.ts / .service.ts  # lists, items (merge on add), clear bought, uncheck all, suggestions
        ├── search/
        │   └── search.routes.ts / .controller.ts / .service.ts  # searchEverything (also used by assistant search_everything)
        ├── capture/
        │   ├── capture.routes.ts / .controller.ts / .service.ts  # parse (AI → typed items, sanitized), commit (create tools, no AI)
        │   └── capture.prompts.ts  # CAPTURE_PROMPT (short on purpose: it runs on every capture)
        ├── brainstorms/
        │   └── brainstorms.routes.ts / .controller.ts / .service.ts  # inbox, keep, process (→ task / reminder), restore
        ├── events/
        │   ├── events.routes.ts / events.controller.ts / events.service.ts  # list (upcoming / past), calendar occurrences, CRUD
        │   └── events.utils.ts     # occurrenceStarts, currentOrNext, startAfter, notifyTimeAfter (reuse nextOccurrence)
        ├── reminders/
        │   ├── reminders.routes.ts / reminders.controller.ts / reminders.service.ts
        │   └── reminders.utils.ts  # nextOccurrence (recurrence, @date-fns/tz), zonedTime
        └── assistant/
            ├── assistant.routes.ts / assistant.controller.ts  # NDJSON stream, conversations, proposals, capture
            ├── assistant.service.ts       # runTurn (one turn: prompt, tool loop, events, storing), cancelRun, captureInChat
            ├── assistant.operations.ts    # OPERATIONS (every data-changing tool), needsApproval, draft / edit / apply / undo one change
            ├── assistant.proposals.ts     # Stored proposals: approve (atomic claim), reject, edit, undo
            ├── assistant.briefing.ts      # briefDay: facts of the day → the dashboard summary, checked before it's sent
            ├── assistant.drafts.ts        # The approval gate of a turn: propose_changes, revise_draft, holding risky direct calls
            ├── assistant.conversations.ts # Stored conversations and messages, search, excluded context
            ├── assistant.sources.ts       # Which records an answer is based on
            ├── assistant.types.ts         # Shapes stored as JSON and streamed; mirrored in the web app's types/agent.ts
            ├── assistant.prompts.ts       # SYSTEM_PROMPT, QUICK_INSTRUCTIONS (per quick-action mode), isPlanning
            ├── assistant.context.ts       # Task / habit / profile / workspace snapshots embedded in the prompt
            ├── assistant.toolbox.ts       # Tool areas, which ones a request gets (selectAreas), load_tools, dispatch
            └── tools/
                ├── tool.utils.ts      # ToolContext (userId, todayKey, timeZone), argument validation, clip
                ├── task.tools.ts      # Core: list/create/update/delete_task. task_details: get_task, add_subtasks,
                │                      # update_subtask, bulk_update_tasks, list_task_lists, create_task_list
                ├── habit.tools.ts     # Core: list_habits, create/update/delete_habit, log_habit_completion
                ├── search.tools.ts    # Core: search_everything
                ├── goal.tools.ts      # goals: list/get/create/update/delete, progress, journal, status, tasks, links
                ├── reminder.tools.ts  # reminders: list/create/update/delete, reminder_action (local time ↔ UTC)
                ├── event.tools.ts     # events: list_events (occurrences in a day range), create/update/delete_event
                ├── brainstorm.tools.ts # brainstorms: list/add/update/delete, sort_brainstorm (to task / reminder, keep, dismiss)
                ├── shopping.tools.ts  # shopping: list_shopping, add_shopping_items, update/delete_shopping_item
                ├── note.tools.ts      # notes: list/get/create/update/delete (plain text ↔ TipTap HTML)
                └── insight.tools.ts   # insights: get_insights, log_focus_session
```

### Backend conventions (follow these when adding or changing code)

**Adding an endpoint or module**
- Create `src/modules/<name>/` with `<name>.routes.ts`, `<name>.controller.ts` and `<name>.service.ts`.
- Mount the router in `app.ts`: `app.use("/api/<name>", requireAuth, <name>Routes)`.
- Auth is applied **once, at mount level** in `app.ts`. Routers never add `requireAuth` themselves.
- Register static paths before parameterized ones in the same router (`/calendar`, `/lists`, `/stats` before `/:id`).

**Data scoping**
- Every Prisma query is scoped to the authenticated user, `req.userId!`, which controllers pass to services as the first argument.
- Use `where: { id, userId }`. For child records such as subtasks, verify ownership of the parent first (`assertTaskOwner`).
- Never trust an id from the client or from the LLM without this check.

**Errors**
- Express 5 forwards rejected promises to the error handler, so handlers don't need `try/catch`.
- For expected failures, `throw notFound("X not found")` (or `new HttpError(status, msg)`) from a service. The response is `{ error: message }`.
- Unexpected errors become `500 { error: "Internal server error" }`. Prisma `P2025` (record not found) becomes `404 { error: "Not found" }`.
- A few endpoints intentionally keep their own `try/catch` and message:
  - users: "Failed to fetch profile" / "Failed to update profile"
  - assistant: 503 busy and "Failed to generate response"
- Error JSON shape is always `{ error: string }`. The assistant 503 response also includes `message` and `retryAfterSec`, which the frontend reads.

**Validation**
- Validation uses **zod** (v4) in controllers: a schema next to the handler and `parse(schema, req.body | req.query)` from `utils/validate.ts`, which throws `400 { error }` with the first issue ("title is required"; custom messages are lowercase predicates, prefixed with the field name).
  - Reuse the field schemas in `validate.ts` (`requiredText`, `optionalText`, `id`, `optionalId`, `dayKey`, `timeOfDay`, `dateString`, `dateTime`, `timeZone`, `COLORS`, `PRIORITIES`, `queryInt`, `queryFlag`).
  - PATCH-style bodies: make the schema `.partial()` and use `has(body, key)` to tell "absent = unchanged" from "null = clear" (see goals / reminders `parseBody`, which the assistant tools reuse).
  - Services keep their own business-rule checks (e.g. the task repeat rules) and ownership checks.

**Security**
- `helmet()` sets the security headers (`Cross-Origin-Resource-Policy: cross-origin`, since the frontend is on another origin).
- Rate limits (`middleware/rate-limit.ts`, in-memory, so per instance): every `/api` request 1500 / 15 min per IP; `/api/auth` 300 / 15 min per IP, sign-in / sign-up / password endpoints 10 **failed** attempts / 15 min, sign-ups 5 / hour; `/api/assistant` and `/api/capture/parse` 8 / min and 150 / day per user (shared); `/notes/unfurl` 30 / min per user; public `/notifications/action` 30 / min and `/dispatch` 6 / min per IP. Add a limiter to any new public or costly endpoint.

**Config and env**
- Read env vars only through `env` from `config/env.ts`. Add new variables there.

**Imports**
- Always use the `@/` alias, which maps to `neura-api/src/`, the same as the frontend. Relative imports (`./`, `../`) are not used anywhere, including inside the same module.
  Example: `import { prisma } from "@/lib/prisma"`, `import * as tasks from "@/modules/tasks/tasks.controller"`.
- How the alias is resolved:
  - **Type-check:** `paths` in `neura-api/tsconfig.json`.
  - **Dev:** `npm run dev` preloads `tsconfig-paths/register`.
  - **Build:** `npm run build` runs `tsc-alias` after `tsc`, which rewrites `@/` into relative paths inside `dist/`. Production (`node dist/index.js`) therefore needs no alias package at runtime.
- If you change the build or dev scripts, keep `tsc-alias` / `-r tsconfig-paths/register` in them. Without these, the server fails at startup with "Cannot find module '@/…'".

**Naming**
- Files are kebab-case with a role suffix: `focus-sessions.service.ts`, `require-auth.ts`.
- Controllers and services export named functions. Import them as namespaces (`import * as tasks from "./tasks.controller"`).

**Field names**
- The task endpoints accept snake_case `due_date` / `list_id`, which `toTaskData` in `tasks.service.ts` maps to `dueDate` / `listId`.
- Responses return Prisma's camelCase objects.

**Assistant tools**
- Tool schemas use Gemini-style `functionDeclarations` groups. `toGroqTools` in `lib/groq.ts` converts them to OpenAI/Groq format.
- To add a tool:
  1. Add the schema and a `case` in `execute*Tool`.
  2. If the tool changes data, add it to `OPERATIONS` in `assistant.operations.ts` (kind, action, id argument), and to `needsApproval` when it is destructive. A tool missing there runs unnoticed: no approval, no badge.
  3. If it changes data, add it to `TOOL_ACTIONS` in `neura-web/.../assistant/lib/toolActions.ts`, and return `{ created | updated | deleted: { id, title, meta? } }` so `ActionBadge` can show it.
  4. If drafts of it should be editable, add its fields to `EDITABLE` on both sides (`assistant.operations.ts`, web `lib/operationFields.ts`).
  5. A new file needs its group registered in `assistant.toolbox.ts`.
- Each model has an 8K tokens-per-minute limit, and every schema counts on every round. Only the core group is always sent; the rest are areas, added by keyword / mode / @mention (`selectAreas`) or by the model through `load_tools`. Keep descriptions short and add new tools to an area, not to core.
- Tools call the module's service rather than duplicating its logic. Throw `HttpError` for expected failures: the toolbox returns the message to the model so it can correct itself. Goal and reminder tools reuse the controllers' `parseBody`, so their fields are snake_case.
- Notes hold inline images as data URLs, so tools only exchange plain text (`htmlToText` / `textToHtml`), and a full rewrite is refused for a note with images.

**Dependencies and deploy (Render)**
- Render installs with production settings, so **devDependencies are not installed** during the build.
- Every package the build needs must be in `dependencies`: `typescript`, `tsc-alias`, `@types/express`, `@types/cors`, `@types/node`, and any new `@types/*` package.
- Only dev-only tools stay in `devDependencies`: `ts-node-dev`, `tsconfig-paths`.
- If a new import compiles locally but Render fails with `TS7016: Could not find a declaration file`, its `@types` package is in the wrong section.

**Verification**
- `npx tsc --noEmit` in `neura-api` must report 0 errors.
- The `build` script is `prisma generate && tsc && tsc-alias`. A type error fails the deploy, and Render keeps the previous version running.
- To reproduce Render locally, use a fresh copy:
  - Install with `NODE_ENV=production npm ci`.
  - Run `npm run build`. Prisma needs `DATABASE_URL` set, even to a dummy value.

### API (all prefixed with `/api`, all require auth except `/api/auth/*`)

| Base | Endpoints |
|---|---|
| `/auth/*` | Better Auth handler (sign-in, sign-up, session, sign-out) |
| `/tasks` | `GET /`, `POST /`, `GET /calendar`, `GET /:id`, `PUT /:id`, `PATCH /:id/toggle` (`{ completed, today? }`, returns the task + `next`), `PATCH /reorder` (`{ task_ids }`, the manual order top to bottom, 204), `DELETE /:id`. `POST`/`PUT` accept `repeat`, `repeat_interval`, `repeat_weekdays`, `repeat_until` (omitted = unchanged) |
| `/tasks` (subtasks) | `POST /:taskId/subtasks`, `PUT /:taskId/subtasks/:subtaskId`, `PATCH /:taskId/subtasks/:subtaskId/toggle`, `DELETE /:taskId/subtasks/:subtaskId` |
| `/tasks/lists` | `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| `/tasks/tags` | `GET /` (with `taskCount`), `POST /` (`{ name, color }`, 409 on duplicate name), `PUT /:id`, `DELETE /:id`. Tasks: `PATCH /tasks/:id/tags` (`{ tag_ids }`); `POST`/`PUT /tasks` accept optional `tag_ids` (omitted = unchanged) |
| `/notes` | `GET /?task_id=&list_id=`, `POST /` (optional `folder_id`, `goal_id`, `task_id`, `list_id`), `GET /:id`, `PUT /:id` (content only), `PATCH /:id/links` (`folder_id` / `goal_id` / `task_id` / `list_id`; null unlinks, omitted = unchanged), `DELETE /:id`, `GET /link-options` (goals, open tasks, lists), `GET /unfurl?url=` (oEmbed preview or null) |
| `/notes/folders` | `GET /` (with `noteCount`, `goal`), `POST /` (`{ name, color?, goal_id? }`, 409 on duplicate name), `PATCH /:id`, `DELETE /:id?notes=keep\|delete` |
| `/habits` | `GET /?view=&date=&today=&weekStartsOn=`, `POST /`, `PATCH /:id`, `DELETE /:id`, `POST /:id/toggle` (body `{ date }`) |
| `/focus-sessions` | `GET /`, `GET /stats`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| `/users` | `GET /me`, `PATCH /me` |
| `/goals` | `GET /?archived=&today=`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id?reminders=keep\|delete`, `PATCH /:id/status`, `POST /:id/extend`, `POST /:id/archive`, `POST /:id/progress`, `POST /:id/notes`, `DELETE /:id/logs/:logId`, `GET /:id/reminders`, `POST /:id/tasks` (`show_in_tasks`, default false), `PATCH /:id/tasks/:taskId` (partial: `title`, `description`, `priority`, `due_date`, `show_in_tasks`), `DELETE /:id/tasks/:taskId`, `GET /:id/link-options` (tasks, notes, folders), `POST /:id/links` (`type`: task \| note \| folder), `DELETE /:id/links/:type/:targetId` |
| `/reminders` | `GET /?view=upcoming\|snoozed\|done\|all&goal_id=&task_id=&note_id=`, `POST /`, `GET /counts`, `GET /link-options`, `PATCH /:id`, `DELETE /:id`, `POST /:id/complete` (`{ scope }`), `/skip`, `/reopen`, `/snooze` (`{ until }`), `/pause`, `/resume` |
| `/events` | `GET /?view=upcoming\|past` (each with `nextStart` / `nextEnd`), `GET /calendar?from=&to=` (ISO, max 100 days; every occurrence with `occurrenceStart` / `occurrenceEnd`), `POST /` (`title`, `start_at`, `end_at`, `time_zone`, optional `all_day`, `description`, `location`, `color`, `repeat`, `interval`, `weekdays`, `repeat_until`, `remind_minutes` 0–1440 \| null), `PATCH /:id` (partial, whole series), `DELETE /:id` |
| `/brainstorms` | `GET /?status=inbox\|processed`, `POST /` (`{ content }`), `DELETE /processed`, `PATCH /:id`, `DELETE /:id`, `POST /:id/keep`, `POST /:id/process` (`{ task_id }` \| `{ reminder_id }` \| `{ shopping_list_id }` \| `{}` to dismiss), `POST /:id/restore` |
| `/notifications` | `GET /public-key`, `POST /subscription` (`{ subscription, time_zone }`), `DELETE /subscription` (`{ endpoint }`), `GET /settings`, `PATCH /settings` (`reminders`, `task_digest`, `task_digest_hour`, `task_nudge`, `task_nudge_hour`, `time_zone`), `POST /test`, `GET /inbox?today=`. Public (no session): `POST /action` (`{ token }`), `POST /dispatch` (header `x-cron-secret`) |
| `/intentions` | `GET /`, `POST /` (`{ title }`, max 80 chars, 8 per user), `PATCH /:id` (`{ title }`), `DELETE /:id` |
| `/shopping` | `GET /lists` (with `itemCount`, `checkedCount`, `total`, `remainingTotal`, `preview`), `POST /lists` (`{ name, color? }`, max 50), `PATCH /lists/reorder` (`{ ids }`), `GET /lists/:id` (with `items`), `PATCH /lists/:id`, `DELETE /lists/:id`, `POST /lists/:id/items` (one item or `{ items: [...] }`: `name`, `quantity`, `unit`, `category`, `price`, `note`), `PATCH /lists/:id/items/reorder`, `DELETE /lists/:id/items/checked`, `POST /lists/:id/uncheck-all`, `PATCH /items/:id` (partial + `checked`), `DELETE /items/:id`, `GET /suggestions` |
| `/search` | `GET /?q=&types=tasks,goals,…&limit=` (q 1–100 chars, limit per type default 6, max 20). Returns `{ tasks, goals, notes, reminders, habits, brainstorms, lists, shopping }` with a `snippet` around the match |
| `/capture` | `POST /parse` (`{ text, clientDate?, language? }` → `{ ask, items }`; shares the assistant's rate limits, 503 busy like it), `POST /commit` (`{ items (max 10), clientDate?, timeZone?, language? }` → `{ actions }` in the assistant's tool-action shape) |
| `/assistant` | `POST /` (`{ mode: "daily_plan", nextTaskId?, clientDate, timeZone, language }` → `{ summary }`, the dashboard briefing), `POST /stream` (`{ runId, messageId, conversationId?, mode, question, references?, clientDate, timeZone, language }` → NDJSON events), `POST /runs/:id/cancel`, `POST /capture`, `GET /conversations?q=`, `GET` / `DELETE /conversations/:id`, `PUT /conversations/:id/excluded` (`{ ids }`), `PUT /messages/:id/capture`, `POST /messages/:id/actions/:index/undo`, `POST /proposals/:id/approve` and `/reject` (`{ ids? }`), `PATCH /proposals/:id/operations/:opId` (`{ args }`), `POST /proposals/:id/operations/:opId/undo` |

`GET /health` (no `/api` prefix) returns `{ status: "ok" }`.

### Data model (Prisma)

- `User`
  - Fields: name, email, image, age, job, gender, weekStartsOn (`Int`, default `1`; `6` Sat / `0` Sun / `1` Mon), assistantInstructions (custom instructions, max 1000 chars, added to the assistant's system prompt)
  - Relations: sessions, accounts, tasks, taskLists, notes, focusSessions, habits
- Better Auth tables: `Session`, `Account`, `Verification`
- `TaskList`: name, color, description, userId. Has many tasks and notes.
- `Task`
  - Fields: title, description, completed, completedAt, priority (`"low" | "medium" | "high"`, default `"medium"`), dueDate, dueTime (optional `"HH:mm"` local wall-clock deadline on the due day; null = all day)
  - Relations: userId, listId (optional; set to null when the list is deleted), goalId (optional), subtasks
  - Repeat: `repeat` (`ReminderRepeat` enum), `repeatInterval`, `repeatWeekdays`, `repeatUntil`, `repeatStart` (series anchor), `repeatFromId` (the occurrence it was created from). See "Repeating tasks".
  - `showInTasks` (default `true`): tasks created from a goal page default to `false` and appear only on that goal. `GET /tasks` and `/tasks/calendar` return only `showInTasks: true`, each with its `goal` (`id`, `title`, `parent`). Unlinking a task or deleting its goal sets the flag back to `true`, so the task stays visible.
  - `position` (default `0`): the manual order of the "Custom" sort. See "Sort and manual order".
- `SubTask`: title, completed, taskId (cascade delete)
- `TaskTag`: name (unique per user), color (`colors` union), userId. Many-to-many with `Task` (implicit join table); tasks return `tags: { id, name, color }[]`.
- `Note`: title, description (HTML from TipTap), color, userId; optional folderId, goalId, taskId, listId (all set null when the target is deleted)
- `NoteFolder`: name (unique per user), color, userId, goalId (optional). Has many notes.
- `FocusSession`
  - Fields: name, description, tag (enum: `work`, `personal`, `study`, `break`, `other`), duration (actual focused seconds), startTime, endTime, userId
- `Habit`: title, color, startDate, durationDays (null means tracked forever), isArchived, userId. Has many entries.
- `HabitEntry`: date, habitId. Unique on `(habitId, date)`, so there is one completion per day.
- `Goal`
  - Fields: title, successCriteria, description, category, color, period, startDate / endDate (calendar days), metric, startValue / targetValue / currentValue / unit, status, completedAt, archivedAt, position
  - Relations: parentId (sub-goals), tasks (`Task.goalId`), notes (`Note.goalId`), noteFolders (`NoteFolder.goalId`), reminders, logs
- `GoalLog`: type (`created`, `progress`, `note`, `status`, `extended`, `metric_changed`), value, note, meta.
- `Reminder`
  - Fields: title, description, startAt, scheduledAt, snoozedUntil, nextAt, timeZone, repeat / interval / weekdays / repeatUntil, status, suspendedBy, origin (`manual` / `goal_auto`), autoKind
  - Relations: at most one of goalId (cascade) or taskId / noteId (set null)
- `Event`: title, description, location, color, allDay, startAt / endAt (first occurrence), timeZone, repeat (`ReminderRepeat`) / interval / weekdays / repeatUntil, remindMinutes, notifyAt (next push time, moved on when sent). See "Events".
- `ReminderLog`: one row per completed (`done`) or `skipped` occurrence.
- `PushSubscription`: endpoint (unique per browser), p256dh, auth, userAgent, userId. Deleted when the push service answers 404/410.
- `NotificationSettings` (1:1 with User, `userId` is the id): timeZone, reminders, taskDigest / taskDigestHour, taskNudge / taskNudgeHour, digestSentOn / nudgeSentOn.
- `Reminder.firedAt`: the `nextAt` a push was last sent for. Reset when the reminder is rescheduled.
- `Brainstorm`: content, status (`inbox` / `processed`), reviewedAt (null = new), processedAt, convertedTo (`task` / `reminder` / `shopping` / null = dismissed), taskId / reminderId / shoppingListId (set null when the target is deleted).

- `ShoppingList`: name, color, position, userId. Has many items (cascade).
- `ShoppingItem`: name, quantity / unit, category, price (estimated, whole line), note, checked / checkedAt, position, listId, userId.

- `Conversation`: title, excludedIds (records it may not use), userId. Has many `ConversationMessage` (role, content, `data` JSON: activities, sources, actions, proposalId, how it ended) and `AssistantProposal` (title, summary, status, `operations` JSON).
- `Intention`: title, userId. "These days" focuses on the dashboard (not tasks); also sent to the assistant in the profile block.

All IDs are `cuid()` strings. Child rows are cascade-deleted with their user.

### AI assistant

"Neura is the navigator of the workspace, not a chatbot in it." Three rules hold everything together: nothing shown is simulated, a draft never looks saved, and the approval rules are code, not prompt text.

1. `useAssistant` posts to `/assistant/stream` and reads events: `start`, `phase`, `activity` (one real step, `active` → `done` / `failed`), `done` (message + proposal), `title`, `error`. `lib/agentState.ts` turns them into exactly one `AgentState`; every label, the mark and the timeline follow from it.
2. The server owns the conversation. A message is stored under the client's `messageId`, so sending it again returns the stored answer or replaces a failed one. A closed connection doesn't stop the run; only Stop (`/runs/:id/cancel`) does. After a reload the web polls until the answer is there.
3. `assistant.service` builds the prompt (date, profile, task / habit / workspace snapshots, references, open draft, recent turns; excluded records removed) and `lib/groq.ts` runs the tool loop (up to 6 rounds, rotating through the model pool; `AssistantBusyError` when all are busy).
4. **What needs approval** (`assistant.drafts.ts`, `needsApproval`): deletes, bulk updates, closing a goal, rewriting a note, any change in a planning request, and reorganising more than one record in a turn. Everything else that was clearly asked for runs at once and gets a badge with Undo where that is safe.
5. **Proposals** are stored operations (real tool calls with checked arguments). Approve claims the proposal atomically, runs the chosen operations one by one, and refuses a record that was changed or deleted since. Failed ones can be edited or retried; finished ones never run twice. The request after a rejection is proposed again, never applied directly. A follow-up request revises the open draft in place.
6. Changes the server refused while drafting are stored as `refused` and always shown, whatever the model's reply claims. A plan can't mark tasks as done unless the user said they are, and one that skips all of the day's open tasks is sent back to the model once.
7. How an answer ended (`error`, `cancelled`, `interrupted`, empty reply with a proposal) is data; the web words it, so it follows the language.
8. The user's `assistantInstructions` are appended to the system prompt; they can't lift the approval rules. The assistant replies in the user's language (Persian and English). Mode `daily_plan` has no tools and isn't stored.
9. A planning reply that talks of a draft when none exists (`claimsDraft`) is sent back to the model once, and dropped if it says so again.

### Dashboard ("Today")

- Order: header (date + the day's numbers as links) → Daily briefing → one 12-column grid: Priority tasks | Timeline, Habits this week | Upcoming & reminders, Goals (+ "These days") | Quick access. Cards of a row share their height; keep it one grid, not two independent columns. Single column below `lg`, Goals and Quick access folded on phones.
- Each record has one home, and overdue is counted only in Priority tasks.
- **Rules decide, the AI only words it.** Next step and insights are pure functions (`utils/briefing.ts`) over live data; `assistant.briefing.ts` writes a short summary from facts and rejects numbers that aren't in them. Without AI the card shows the plain facts.
- **AI calls:** `useDailyBriefing` tries by itself at most once an hour per account, day and language (localStorage, failed tries count, not while collapsed), otherwise only from the refresh button. Never add a refetch on load or focus. `forgetDailyBriefing` clears it on sign-out.
- Everything "with Neura" goes through `useAskNeura`; changes come back as a proposal to approve (modes `review_overdue`, `find_time`).
