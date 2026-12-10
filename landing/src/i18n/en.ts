export type CaptureKind = "task" | "event" | "reminder" | "shopping" | "idea" | "note";

export interface CaptureExample {
  /** What the visitor "types" */
  text: string;
  /** Short chip label */
  chip: string;
  kind: CaptureKind;
  title: string;
  /** Fields shown on the card, in order */
  fields: string[];
}

const en = {
  meta: {
    title: "Neura | Your second brain, organized",
    description:
      "Tasks, notes, habits, goals, reminders and a focus timer in one calm workspace, with an AI assistant that speaks Persian and English.",
  },
  skip: "Skip to content",
  nav: {
    home: "Neura home",
    primary: "Primary",
    workflow: "Workflow",
    features: "Features",
    assistant: "Assistant",
    faq: "FAQ",
    signIn: "Sign in",
    getStarted: "Get started",
    menu: "Menu",
    closeMenu: "Close menu",
    language: "فارسی",
    languageLabel: "Switch to Persian",
  },
  hero: {
    title: "Your second brain, organized.",
    sub: "Bring tasks, goals, notes and ideas together, and turn them into progress.",
    primary: "Get started",
    secondary: "See how it works",
    shotAlt: "The Neura dashboard: next up, today's timeline, habits to check in and priority tasks",
  },
  capture: {
    label: "Quick capture",
    placeholder: "Capture anything, or ask Neura…",
    tryOne: "Try one",
    sorted: "Neura sorted it as",
    save: "Save in Neura",
    kinds: {
      task: "Task",
      event: "Event",
      reminder: "Reminder",
      shopping: "Shopping",
      idea: "Idea",
      note: "Note",
    } satisfies Record<CaptureKind, string>,
    examples: [
      {
        text: "Dentist Thursday at 5 at Downtown Dental",
        chip: "Dentist Thursday at 5",
        kind: "event",
        title: "Dentist",
        fields: ["Thu", "5:00 PM", "Downtown Dental"],
      },
      {
        text: "Buy milk, eggs and bread",
        chip: "Buy milk and eggs",
        kind: "shopping",
        title: "Groceries",
        fields: ["Milk", "Eggs", "Bread"],
      },
      {
        text: "Remind me to call mom Friday at 6pm",
        chip: "Call mom Friday",
        kind: "reminder",
        title: "Call mom",
        fields: ["Fri", "6:00 PM"],
      },
      {
        text: "Pay the electricity bill tomorrow",
        chip: "Pay the bill",
        kind: "task",
        title: "Pay the electricity bill",
        fields: ["Tomorrow", "Bills"],
      },
      {
        text: "Idea: a loyalty card for the shop project",
        chip: "An idea",
        kind: "idea",
        title: "A loyalty card for the shop project",
        fields: ["Inbox"],
      },
    ] as CaptureExample[],
  },
  manifesto:
    "Your brain is for having ideas, not holding them. Neura gives every thought a place to grow, connects your knowledge with your goals, and helps turn intentions into action, so you can focus on making meaningful progress.",
  workflow: {
    title: "From a passing thought to a finished thing.",
    steps: [
      {
        name: "Capture",
        body: "Type, press Enter, move on. The brainstorm inbox holds every idea until you're ready for it.",
        shot: "brainstorms",
        alt: "The brainstorm inbox with ideas grouped by day",
      },
      {
        name: "Organize",
        body: "Turn ideas into tasks with lists, tags, subtasks and due dates, or link them to a goal.",
        shot: "tasks",
        alt: "All tasks with due dates, priorities, lists and tags",
      },
      {
        name: "Focus",
        body: "Start a session, silence the noise. Every minute is logged and counted toward your week.",
        shot: "focus",
        alt: "The focus timer, ready at 25 minutes",
      },
      {
        name: "Reflect",
        body: "See goals, pace and habits at a glance. Know what moved and what needs a review.",
        shot: "habits",
        alt: "The habit tracker's week view with streaks and completion",
      },
    ],
  },
  features: {
    title: "Everything in one place. Nothing you don't need.",
    tabsLabel: "Features",
    items: [
      {
        tab: "Tasks",
        title: "Tasks that keep up with you",
        body: "Lists, tags, subtasks, priorities and due dates. Filter by tag, switch views, and see a goal's tasks right where they belong.",
        shot: "tasks",
        alt: "The tasks page",
      },
      {
        tab: "Calendar",
        title: "A calendar that reads at a glance",
        body: "Month and week views with priority bars, overdue badges and keyboard navigation.",
        shot: "calendar",
        alt: "The calendar's month view with events and tasks",
      },
      {
        tab: "Habits",
        title: "Habits, visualized",
        body: "Week, month and year views with streaks.",
        shot: "habits",
        alt: "The habit tracker",
      },
      {
        tab: "Goals",
        title: "Goals with a pace",
        body: "Numeric, milestone, task-based or manual, with a clear \"needs review\" when time is up.",
        shot: "goals",
        alt: "Goals with progress and pace",
      },
      {
        tab: "Notes",
        title: "Notes that link up",
        body: "Rich text, code, toggles and link cards, connected to goals, tasks and lists.",
        shot: "notes",
        alt: "The notes page with folders",
      },
      {
        tab: "Reminders",
        title: "Reminders that reach you",
        body: "Repeat daily, weekly or monthly. Web push even when the app is closed.",
        shot: "reminders",
        alt: "Reminders grouped by when they are due",
      },
      {
        tab: "Search",
        title: "Search everything, instantly",
        body: "One palette for tasks, notes, goals, reminders, habits and ideas.",
        shot: "search",
        alt: "The search palette finding a goal and a note",
      },
    ],
  },
  assistant: {
    title: "Say it once. Neura handles the rest.",
    lead: "Tell Neura what you need. Your assistant understands your workspace, helps organize your priorities, and turns everyday requests into actions.",
    checks: [
      "Plans your day from what's actually due",
      "@mention any task, goal or note for context",
      "Asks before anything destructive",
    ],
    chatTitle: "Assistant",
    online: "online",
    input: "Ask anything… try",
    inputMention: "@Launch v2",
    thread: [
      { from: "user", text: "Plan my week and remind me to call mom on Friday at 6pm", lang: "en" },
      {
        from: "bot",
        text: "Done. I spread your 6 open tasks across the week, and the investor update goes first on Monday. Your reminder is set.",
        badges: ["Updated 6 tasks", "Created: Call mom"],
        lang: "en",
      },
    ] as { from: "user" | "bot"; text: string; badges?: string[]; lang: "en" | "fa" }[],
  },
  principles: {
    title: "Fast by default. Calm by design.",
    items: [
      { keys: ["Ctrl", "K"], title: "Keyboard-first", body: "Search, capture and navigate the calendar without touching the mouse." },
      { keys: ["EN", "فا"], title: "Context-aware AI", body: "Understands your tasks, goals and notes to provide relevant assistance." },
      { keys: ["Ctrl", "S"], title: "Autosave everywhere", body: "Notes save as you type. Close the tab, nothing is lost." },
      { keys: ["☾", "☀"], title: "Light and dark", body: "A warm, quiet interface that stays out of your way, day or night." },
    ],
  },
  faq: {
    title: "Questions, answered.",
    items: [
      {
        q: "Does the assistant understand Persian?",
        a: "Yes. Write in Persian or English and it replies in the same language. It can create and update tasks, habits, goals, reminders, notes and brainstorm items for you.",
      },
      {
        q: "Will I get notifications when the app is closed?",
        a: "On Android and desktop Chromium browsers, yes: enable Web Push in Settings, Notifications. You can mark a task done or snooze a reminder right from the notification. In-app alerts always work.",
      },
      {
        q: "How are goals measured?",
        a: "Pick a measure: a number (works for decreasing targets too), milestones from sub-goals, completed linked tasks, or a manual 0 to 100. Neura shows your pace against the time elapsed.",
      },
      {
        q: "Can I connect notes to my tasks and goals?",
        a: "Every note can live in a folder and link to a goal, a task and a list. Open a goal and you'll see its notes, tasks and reminders together.",
      },
      {
        q: "Which day does my week start on?",
        a: "Your choice: Saturday, Sunday or Monday. The calendar, habit grids and dashboard all follow it.",
      },
    ],
  },
  cta: {
    title: "Make room for what matters. Start with Neura.",
    sub: "Tasks, notes, habits and goals, set up in under a minute.",
    primary: "Create your account",
    secondary: "Sign in",
  },
  footer: {
    tagline: "Your second brain, organized.",
    product: "Product",
    account: "Account",
    signUp: "Sign up",
    toTop: "Back to top",
  },
};

export type Dict = typeof en;
export default en;
