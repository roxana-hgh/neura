import { format } from "date-fns";
import i18n from "@/i18n/i18n";

export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) return i18n.t("focus.duration.hm", { h: hours, m: minutes });
  if (minutes > 0) return i18n.t("focus.duration.ms", { m: minutes, s: seconds });
  return i18n.t("focus.duration.s", { s: seconds });
}

export function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return {
    minutes: minutes.toString().padStart(2, "0"),
    seconds: seconds.toString().padStart(2, "0"),
  };
}

export const TAG_LABELS: Record<string, string> = {
  get work() { return i18n.t("focus.tags.work"); },
  get personal() { return i18n.t("focus.tags.personal"); },
  get study() { return i18n.t("focus.tags.study"); },
  get break() { return i18n.t("focus.tags.break"); },
  get other() { return i18n.t("focus.tags.other"); },
  get untagged() { return i18n.t("focus.tags.untagged"); },
};

export const TAG_COLORS: Record<string, string> = {
  work: "bg-sky-500",
  personal: "bg-pink-500",
  study: "bg-amber-500",
  break: "bg-emerald-500",
  other: "bg-violet-400",
  untagged: "bg-neutral-500",
};

// src/lib/time.ts
export const TAG_BADGE_CLASSES: Record<string, string> = {
  work: "border-sky-500/40 text-sky-700 bg-sky-500/10 dark:text-sky-400",
  personal: "border-pink-500/40 text-pink-700 bg-pink-500/10 dark:text-pink-400",
  study: "border-emerald-500/40 text-emerald-700 bg-emerald-500/10 dark:text-emerald-400",
  break: "border-amber-500/40 text-amber-700 bg-amber-500/10 dark:text-amber-400",
  other: "border-violet-500/40 text-violet-700 bg-violet-500/10 dark:text-violet-400",
  untagged: "border-neutral-500/40 text-neutral-700 bg-neutral-500/10 dark:text-neutral-400",
};
export function formatDurationClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((n) => n.toString().padStart(2, "0")).join(":");
}

export function defaultSessionName(startTime: Date): string {
  return i18n.t("focus.defaultName", { time: format(startTime, "HH:mm") });
}
