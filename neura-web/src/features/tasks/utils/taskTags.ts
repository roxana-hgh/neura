import type { colors } from "@/types/color";
import type { Task, TaskTag } from "@/features/tasks/types/task";
import type { TagMatchMode } from "@/features/tasks/stores/tasksStore";
import i18n from "@/i18n/i18n";

export const TAG_NAME_MAX = 30;

/** Pastel pill (the `--pastel-*` tokens in index.css) + solid dot per color.
 *  Class names are written out so Tailwind keeps them. */
export const TAG_STYLES: Record<colors, { chip: string; dot: string; label: string }> = {
  blue:   { get label() { return i18n.t("common.colors.blue"); }, dot: "bg-blue-500",   chip: "bg-pastel-sky text-pastel-sky-foreground ring-pastel-sky-foreground/15" },
  green:  { get label() { return i18n.t("common.colors.green"); }, dot: "bg-emerald-500", chip: "bg-pastel-mint text-pastel-mint-foreground ring-pastel-mint-foreground/15" },
  red:    { get label() { return i18n.t("common.colors.red"); }, dot: "bg-rose-500",   chip: "bg-pastel-blush text-pastel-blush-foreground ring-pastel-blush-foreground/15" },
  yellow: { get label() { return i18n.t("common.colors.yellow"); }, dot: "bg-amber-400",  chip: "bg-pastel-butter text-pastel-butter-foreground ring-pastel-butter-foreground/15" },
  orange: { get label() { return i18n.t("common.colors.orange"); }, dot: "bg-orange-500", chip: "bg-pastel-peach text-pastel-peach-foreground ring-pastel-peach-foreground/15" },
  pink:   { get label() { return i18n.t("common.colors.pink"); }, dot: "bg-pink-500",   chip: "bg-pastel-rose text-pastel-rose-foreground ring-pastel-rose-foreground/15" },
  purple: { get label() { return i18n.t("common.colors.purple"); }, dot: "bg-violet-500", chip: "bg-pastel-lavender text-pastel-lavender-foreground ring-pastel-lavender-foreground/15" },
  gray:   { get label() { return i18n.t("common.colors.gray"); }, dot: "bg-zinc-400",   chip: "bg-pastel-stone text-pastel-stone-foreground ring-pastel-stone-foreground/15" },
};

export const TAG_COLORS = Object.keys(TAG_STYLES) as colors[];

/** A color for a new tag: the first one not used yet, then cycling. */
export function nextTagColor(existing: Pick<TaskTag, "color">[]): colors {
  const used = new Set(existing.map((t) => t.color));
  return TAG_COLORS.find((c) => !used.has(c)) ?? TAG_COLORS[existing.length % TAG_COLORS.length];
}

/** Collapses whitespace, the same way the API stores the name. */
export const normalizeTagName = (name: string) => name.trim().replace(/\s+/g, " ");

export function filterTasksByTags<T extends Pick<Task, "tags">>(
  tasks: T[] | undefined,
  tagIds: string[],
  mode: TagMatchMode,
): T[] | undefined {
  if (!tasks || !tagIds.length) return tasks;
  return tasks.filter((task) => {
    const ids = new Set(task.tags.map((t) => t.id));
    return mode === "all" ? tagIds.every((id) => ids.has(id)) : tagIds.some((id) => ids.has(id));
  });
}
