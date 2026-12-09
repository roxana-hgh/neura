import type { ElementType } from "react";
import { Bell, CalendarClock, CircleCheckBig, Lightbulb, NotebookPen, ShoppingCart } from "lucide-react";
import i18n from "@/i18n/i18n";
import type { CaptureItem, CaptureKind } from "@/features/assistant/types/capture";

interface KindStyle {
  icon: ElementType;
  /** Icon tile: tinted background + colored icon */
  tile: string;
  label: string;
}

const style = (kind: CaptureKind, icon: ElementType, tile: string): KindStyle => ({
  icon,
  tile,
  get label() {
    return i18n.t(`assistant.capture.kinds.${kind}`);
  },
});

export const CAPTURE_KINDS: CaptureKind[] = ["task", "event", "reminder", "shopping", "idea", "note"];

export const KIND_STYLES: Record<CaptureKind, KindStyle> = {
  task: style("task", CircleCheckBig, "bg-sky-500/10 text-sky-600 dark:text-sky-400"),
  event: style("event", CalendarClock, "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"),
  reminder: style("reminder", Bell, "bg-amber-500/10 text-amber-600 dark:text-amber-400"),
  shopping: style("shopping", ShoppingCart, "bg-orange-500/10 text-orange-600 dark:text-orange-400"),
  idea: style("idea", Lightbulb, "bg-violet-500/10 text-violet-600 dark:text-violet-400"),
  note: style("note", NotebookPen, "bg-teal-500/10 text-teal-600 dark:text-teal-400"),
};

/** Fields each kind can hold (the card shows only these). */
export const KIND_FIELDS: Record<CaptureKind, { when: boolean; location: boolean; tag: boolean; details: boolean }> = {
  task: { when: true, location: false, tag: true, details: false },
  event: { when: true, location: true, tag: false, details: false },
  reminder: { when: true, location: false, tag: false, details: false },
  shopping: { when: false, location: false, tag: false, details: false },
  idea: { when: false, location: false, tag: false, details: true },
  note: { when: false, location: false, tag: false, details: true },
};

/**
 * Obvious questions / requests go straight to the chat, so they don't pay for a parse call first.
 * Kept conservative: anything else is parsed, and the model can still answer `ask`.
 */
const QUESTION =
  /[?؟]\s*$|^\s*(what|when|where|why|how|who|which|can you|could you|should i|help me|summari[sz]e|show me|tell me|give me|چی|چه|چطور|چرا|کجا|کدوم|کدام|آیا|کمکم|خلاصه|نشونم|نشانم|بگو)/i;

export const looksLikeQuestion = (text: string) => QUESTION.test(text);

/** Switching the kind keeps what still makes sense (title, date), so a fix is one tap. */
export function switchKind(item: CaptureItem, kind: CaptureKind): CaptureItem {
  if (kind === item.kind) return item;
  const next: CaptureItem = { ...item, kind };
  if (kind === "shopping" && !item.items?.length) {
    next.items = item.title.split(/[,،]| and | و /).map((name) => ({ name: name.trim() })).filter((i) => i.name);
  }
  if (item.kind === "shopping" && item.items?.length && kind !== "shopping") {
    next.title = item.items.map((i) => i.name).join("، ");
  }
  if (!KIND_FIELDS[kind].when) {
    delete next.date;
    delete next.time;
  }
  if (!KIND_FIELDS[kind].tag) delete next.tag;
  if (!KIND_FIELDS[kind].location) delete next.location;
  return next;
}

/** "2 kg apples" */
export const shoppingItemLabel = (i: { name: string; quantity?: number; unit?: string }) =>
  [i.quantity, i.unit, i.name].filter((p) => p !== undefined && p !== "").join(" ");

/** The item as the commit endpoint takes it: no client key, no empty strings. */
export function toCommitItem(item: CaptureItem) {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(item)) {
    if (k === "key" || v === undefined || v === "" || (Array.isArray(v) && !v.length)) continue;
    clean[k] = typeof v === "string" ? v.trim() : v;
  }
  return clean;
}
