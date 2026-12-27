import type { ItemKind, Operation, Source } from "@/modules/assistant/assistant.types";

/**
 * What an answer is based on: records that came back from the lookups of this turn, plus snapshot
 * records the answer names. Nothing is guessed, so an empty list means nothing was used.
 */

const MAX_CITED = 12;
const MAX_CHECKED_PER_KIND = 4;
const MIN_TITLE = 3;

type Raw = Omit<Source, "cited">;

const dayOf = (v: unknown) => (v instanceof Date ? v.toISOString() : typeof v === "string" ? v : "").slice(0, 10) || undefined;
const clean = (meta: NonNullable<Source["meta"]>) => {
  const entries = Object.entries(meta).filter(([, v]) => v !== undefined && v !== null && v !== "");
  return entries.length ? { meta: Object.fromEntries(entries) } : {};
};
const [splitDate, splitTime] = [(v?: string) => v?.slice(0, 10), (v?: string) => v?.slice(11, 16) || undefined];

/** One record of any lookup, by the shape the tools return. */
const FROM: Partial<Record<ItemKind, (r: any) => Raw>> = {
  task: (r) => ({ kind: "task", id: r.id, title: r.title, ...clean({ date: dayOf(r.dueDate), time: r.dueTime, priority: r.priority, done: r.completed || undefined }) }),
  habit: (r) => ({ kind: "habit", id: r.id, title: r.title, ...clean({ done: r.doneToday }) }),
  goal: (r) => ({ kind: "goal", id: r.id, title: r.title, ...clean({ progress: r.progress, date: dayOf(r.endDate) }) }),
  note: (r) => ({ kind: "note", id: r.id, title: r.title, ...clean({ text: (r.preview ?? r.text)?.slice(0, 120) }) }),
  reminder: (r) => ({ kind: "reminder", id: r.id, title: r.title, ...clean({ date: splitDate(r.at), time: splitTime(r.at) }) }),
  event: (r) => ({ kind: "event", id: r.id, title: r.title, ...clean({ date: splitDate(r.start), time: splitTime(r.start), text: r.location }) }),
  idea: (r) => ({ kind: "idea", id: r.id, title: String(r.content ?? r.title).split("\n")[0].slice(0, 80) }),
  // items live on their list's page
  shopping: (r) => ({ kind: "shopping", id: r.listId ?? r.id, title: r.list ? `${r.name} (${r.list})` : r.name, ...clean({ done: r.bought === true || undefined }) }),
  list: (r) => ({ kind: "list", id: r.id, title: r.name }),
};

const each = (kind: ItemKind, rows: unknown): Raw[] =>
  (Array.isArray(rows) ? rows : rows ? [rows] : []).filter((r) => r?.id).map(FROM[kind]!);

/** The records in a lookup's result. */
export function recordsIn(tool: string, result: any): Raw[] {
  if (!result || result.error) return [];
  switch (tool) {
    case "list_tasks": return each("task", result.tasks);
    case "get_task": return each("task", result.task);
    case "list_task_lists": return each("list", result.lists);
    case "list_habits": return each("habit", result.habits);
    case "list_goals": return each("goal", result.goals);
    case "get_goal": return [...each("goal", result.goal), ...each("task", result.goal?.tasks), ...each("note", result.goal?.notes)];
    case "list_notes": return each("note", result.notes);
    case "get_note": return each("note", result.note);
    case "list_reminders": return each("reminder", result.reminders);
    case "list_events": return each("event", result.events);
    case "list_brainstorms": return each("idea", result.items);
    case "list_shopping": return each("shopping", result.list ?? result.lists);
    case "search_everything":
      return [
        ...each("task", result.tasks), ...each("habit", result.habits), ...each("goal", result.goals), ...each("note", result.notes),
        ...each("reminder", result.reminders), ...each("idea", result.brainstorms), ...each("shopping", result.shopping),
      ];
    default: return [];
  }
}

export const snapshotRecords = (snapshot: { tasks: any[]; habits: any[]; goals: any[]; events: any[]; reminders: any[] }): Raw[] => [
  ...each("task", snapshot.tasks), ...each("habit", snapshot.habits), ...each("goal", snapshot.goals),
  ...each("event", snapshot.events), ...each("reminder", snapshot.reminders),
];

const normal = (s: string) => s.toLowerCase().replace(/[*_"“”«»`]/g, "").replace(/\s+/g, " ").trim();

/** How many different records a text names by title. */
export const countNamed = (text: string, records: Raw[]) =>
  new Set(records.filter((r) => normal(r.title).length >= MIN_TITLE && normal(text).includes(normal(r.title))).map((r) => r.id)).size;

export function pickSources(
  { looked, known, reply, operations, referenced }: {
    /** Results of this turn's lookups */
    looked: Raw[];
    /** Sent to the model up front; only listed when the answer uses them */
    known: Raw[];
    reply: string;
    operations: Operation[];
    referenced: { id: string }[];
  },
): Source[] {
  const text = normal([reply, ...operations.map((o) => o.args.title ?? o.title)].join("\n"));
  const used = new Set([
    ...referenced.map((r) => r.id),
    ...operations.flatMap((o) => Object.entries(o.args).filter(([k]) => k.endsWith("Id")).map(([, v]) => String(v))),
  ]);
  const cites = (r: Raw) => used.has(r.id) || (normal(r.title).length >= MIN_TITLE && text.includes(normal(r.title)));

  const seen = new Set<string>();
  const unique = (rows: Raw[]) => rows.filter((r) => {
    const key = `${r.kind}:${r.id}`;
    return seen.has(key) ? false : (seen.add(key), true);
  });

  const cited = unique([...looked, ...known].filter(cites)).slice(0, MAX_CITED);
  const perKind = new Map<ItemKind, number>();
  const checked = unique(looked).filter((r) => {
    const n = (perKind.get(r.kind) ?? 0) + 1;
    perKind.set(r.kind, n);
    return n <= MAX_CHECKED_PER_KIND;
  });
  return [...cited.map((r) => ({ ...r, cited: true })), ...checked.map((r) => ({ ...r, cited: false }))];
}

/** Drops records the user removed from the context, wherever they sit in a result. */
export function withoutExcluded<T>(value: T, excluded: ReadonlySet<string>): T {
  if (!excluded.size || !value || typeof value !== "object" || value instanceof Date) return value;
  if (Array.isArray(value)) {
    return value.filter((v) => !(v && typeof v === "object" && excluded.has(v.id))).map((v) => withoutExcluded(v, excluded)) as T;
  }
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => !(v && typeof v === "object" && excluded.has((v as any).id))).map(([k, v]) => [k, withoutExcluded(v, excluded)]),
  ) as T;
}
