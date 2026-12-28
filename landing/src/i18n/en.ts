export type ModuleKey = "tasks" | "calendar" | "goals" | "habits" | "projects" | "notes";
export type OpKind = "task" | "event";

export interface DemoOp {
  kind: OpKind;
  title: string;
  /** "New" or "Change", as the app labels them */
  action: string;
  detail: string;
  /** For a change: the old value, struck through */
  from?: string;
}

const en = {
  meta: {
    title: "Neura | Your personal AI navigator",
    description:
      "One intelligent space to understand your priorities, organize your world and move forward with clarity. Neura connects your tasks, calendar, goals, habits and notes, and asks before it changes anything important.",
  },
  skip: "Skip to content",
  nav: {
    home: "Neura home",
    primary: "Primary",
    product: "Product",
    how: "How it works",
    signIn: "Sign in",
    getStarted: "Get started",
    menu: "Menu",
    closeMenu: "Close menu",
    language: "فارسی",
    languageLabel: "Switch to Persian",
  },
  hero: {
    title: ["Your world, understood.", "Your next move, clearer."],
    sub: "Your personal AI navigator, connecting the pieces of your world and helping you turn complexity into progress.",
    primary: "Meet Neura",
    secondary: "Discover how it works",
  },
  story: {
    note: "App interface with sample data",
    title: ["Not another productivity app.", "A smarter way to navigate your life."],
    lead: "Neura connects your personal information, goals and daily activities to help you make better decisions and take meaningful action.",
    steps: [
      {
        name: "Understand",
        body: "Neura starts from what you already have: open tasks, upcoming events, active goals, the notes you kept. It knows what's due before you explain it.",
        alt: "The Today page: the daily briefing, priority tasks and the day's timeline",
      },
      {
        name: "Navigate",
        body: "It reads those pieces together. A deadline, a goal that's falling behind and a free morning become one clear direction for the week.",
        alt: "A goal with its progress, pace and the tasks that move it forward",
      },
      {
        name: "Act",
        body: "Then the plan turns into real changes in your workspace: tasks moved, time set aside, reminders set. A plan is always yours to check before anything is saved.",
        alt: "A plan prepared by Neura: four changes, waiting for approval",
      },
    ],
  },
  agent: {
    title: ["It doesn't just answer.", "It moves things forward."],
    lead: "Follow one request from a loose thought to a plan that's ready to approve.",
    demoLabel: "Product demo with sample data",
    replay: "Replay",
    stepsLabel: "What Neura is doing",
    steps: [
      "Reviews your tasks",
      "Checks events and deadlines",
      "Connects tasks to goals",
      "Drafts a weekly plan",
      "Shows every change",
      "Waits for your approval",
    ],
    request: "Help me organize my week. I have too many tasks and want to make progress on my goals.",
    working: ["Checking your tasks…", "Reviewing your calendar…", "Reviewing your goals…", "Preparing changes for your review…"],
    done: [
      { label: "Checked your tasks", count: "16" },
      { label: "Reviewed your calendar", count: "8" },
      { label: "Reviewed your goals", count: "4" },
      { label: "Prepared changes for your review", count: "4" },
    ],
    reply:
      "Friday is overloaded, and two of your goals have no time set aside. I'd give each one a morning and move two deadlines earlier.",
    composer: "Ask Neura anything...",
    preview: {
      kinds: "Tasks · Calendar",
      title: "A lighter week with room for your goals",
      draft: "Draft",
      saved: "Approved",
      rejected: "Rejected",
      groups: [
        {
          day: "Tuesday",
          ops: [{ kind: "event", title: "Pricing page, focused time", action: "New", detail: "9:00 – 11:00 AM" }],
        },
        {
          day: "Wednesday",
          ops: [{ kind: "task", title: "Renew the domain", action: "Change", from: "Fri", detail: "Wed" }],
        },
        {
          day: "Thursday",
          ops: [
            { kind: "event", title: "Morning run", action: "New", detail: "7:00 – 7:45 AM" },
            { kind: "task", title: "Write the first blog post", action: "Change", from: "Fri", detail: "Thu" },
          ],
        },
      ] as { day: string; ops: DemoOp[] }[],
      due: "Due",
      note: "Nothing is saved until you approve.",
      savedNote: "In Neura, these four changes would now be in your workspace.",
      rejectedNote: "Nothing was changed. You can still ask for a different version.",
      approve: "Approve all 4",
      reject: "Reject all",
    },
  },
  connected: {
    title: ["Everything connected.", "Nothing lost in the noise."],
    lead: "Your tasks, calendar, goals, habits, projects and notes share one intelligence. Ask about any of them and Neura sees the rest.",
    hint: "One workspace, read as a whole.",
    also: "It also reads your reminders, ideas, shopping lists and focus sessions.",
    modules: {
      tasks: { name: "Tasks", title: "Fix the pricing page layout", meta: "Today · 4:30 PM", why: "Tasks show Neura what's due, and what's slipping." },
      calendar: { name: "Calendar", title: "Design review", meta: "3:00 – 4:00 PM", why: "Your calendar shows where there's really time." },
      goals: { name: "Goals", title: "Launch the new website", meta: "20% · Behind", why: "Goals tell Neura which tasks matter most." },
      habits: { name: "Habits", title: "Read 20 minutes", meta: "3 day streak", why: "Habits keep the plan honest about your energy." },
      projects: { name: "Projects", title: "Website launch", meta: "9 open tasks", why: "Projects keep related work moving together." },
      notes: { name: "Notes", title: "Launch messaging", meta: "Linked to a goal", why: "Notes bring back what you already figured out." },
    } satisfies Record<ModuleKey, { name: string; title: string; meta: string; why: string }>,
  },
  control: {
    title: ["Smart enough to act.", "Thoughtful enough to ask."],
    points: [
      { title: "You stay in control.", body: "Neura works from what you ask, and stops when you say stop." },
      { title: "Important actions require approval.", body: "The rules live in the product itself, so no clever wording gets around them." },
      { title: "Every action is transparent.", body: "You see what it read, what it changed and what it left alone." },
    ],
    levels: [
      {
        name: "A clear request",
        rule: "Runs right away",
        said: "Remind me to call mom on Friday at 6",
      },
      {
        name: "A plan, or several changes",
        rule: "Shown as a draft first",
        said: "Move this week's errands to Saturday",
      },
      {
        name: "Deleting, or closing a goal",
        rule: "Needs your explicit yes",
        said: "Clear out my old errands",
      },
    ],
    result: "Reminder set: Call mom, Fri 6:00 PM",
    undo: "Undo",
    draftTitle: "3 tasks to Saturday",
    draftNote: "Nothing is saved until you approve.",
    approve: "Approve all 3",
    reject: "Reject all",
    deleteTitle: "Delete 5 tasks",
    deleteNote: "This is permanent and can't be undone.",
    deleteAction: "Delete 5 items",
  },
  cta: {
    title: "Make room for what matters.",
    sub: "Neura helps you spend less time managing everything and more time moving forward.",
    primary: "Start navigating with Neura",
  },
  footer: {
    tagline: "Your personal AI navigator.",
    label: "Footer",
    product: "Product",
    about: "About",
    company: "Neura",
    capabilities: "What it connects",
    control: "You stay in control",
    privacy: "Privacy",
    contact: "Contact",
    toTop: "Back to top",
  },
};

export type Dict = typeof en;
export default en;
