import type { ElementType } from "react";
import {
  AlarmClock, CalendarClock, CircleCheckBig, Flame, Lightbulb, List, NotebookPen, ShoppingCart, Target, Timer,
} from "lucide-react";
import i18n from "@/i18n/i18n";
import type { ItemKind } from "@/features/assistant/types/agent";

interface KindInfo {
  icon: ElementType;
  /** "Tasks" */
  label: string;
  /** Where the item lives; tasks have none, they open in place */
  path?: (id: string) => string;
}

const info = (kind: ItemKind, icon: ElementType, path?: KindInfo["path"]): KindInfo => ({
  icon,
  path,
  get label() {
    return i18n.t(`assistant.kinds.${kind}`);
  },
});

export const ITEM_KINDS: Record<ItemKind, KindInfo> = {
  task: info("task", CircleCheckBig),
  event: info("event", CalendarClock, () => "/events"),
  reminder: info("reminder", AlarmClock, () => "/reminders"),
  goal: info("goal", Target, (id) => `/goal/${id}`),
  habit: info("habit", Flame, () => "/habits"),
  note: info("note", NotebookPen, (id) => `/note/${id}`),
  idea: info("idea", Lightbulb, () => "/brainstorms"),
  shopping: info("shopping", ShoppingCart, (id) => `/shopping/${id}`),
  list: info("list", List, (id) => `/list/${id}`),
  focus: info("focus", Timer, () => "/focus"),
};
