import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import type { ElementType } from "react";
import type { AssistantMode } from "@/features/assistant/hooks/useAssistant";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
  CalendarCheck,
  CalendarRange,
  AlarmClock,
  BellPlus,
  ClipboardCheck,
  Target,
  Flame,
  Lightbulb,
  Sunset,
  Plus,
  ListPlus,
  ListTree,
  Pencil,
  Trophy,
  Waypoints,
} from "lucide-react";
import i18n from "@/i18n/i18n";

interface QuickActionsProps {
  onAsk: (mode: AssistantMode, message: string) => void;
  onCompose: (draft: string) => void;
  disabled?: boolean;
  /** "grid": cards for the empty state · "chips": compact scrollable row above the input */
  variant?: "grid" | "chips";
}

interface AskAction {
  id: string;
  mode: AssistantMode;
  message: string; // shown as the user's bubble
  label: string;
  hint: string;
  icon: ElementType;
}

const ASK_ACTIONS: AskAction[] = [
  { id: "plan_day", mode: "plan_day", get message() { return i18n.t("assistant.quick.plan_day.message"); }, get label() { return i18n.t("assistant.quick.plan_day.label"); }, get hint() { return i18n.t("assistant.quick.plan_day.hint"); }, icon: CalendarCheck },
  { id: "next_up", mode: "next_up", get message() { return i18n.t("assistant.quick.next_up.message"); }, get label() { return i18n.t("assistant.quick.next_up.label"); }, get hint() { return i18n.t("assistant.quick.next_up.hint"); }, icon: Target },
  { id: "reschedule_overdue", mode: "reschedule_overdue", get message() { return i18n.t("assistant.quick.reschedule_overdue.message"); }, get label() { return i18n.t("assistant.quick.reschedule_overdue.label"); }, get hint() { return i18n.t("assistant.quick.reschedule_overdue.hint"); }, icon: AlarmClock },
  { id: "plan_week", mode: "plan_week", get message() { return i18n.t("assistant.quick.plan_week.message"); }, get label() { return i18n.t("assistant.quick.plan_week.label"); }, get hint() { return i18n.t("assistant.quick.plan_week.hint"); }, icon: CalendarRange },
  { id: "habit_checkin", mode: "habit_checkin", get message() { return i18n.t("assistant.quick.habit_checkin.message"); }, get label() { return i18n.t("assistant.quick.habit_checkin.label"); }, get hint() { return i18n.t("assistant.quick.habit_checkin.hint"); }, icon: Flame },
  { id: "wrap_up", mode: "wrap_up", get message() { return i18n.t("assistant.quick.wrap_up.message"); }, get label() { return i18n.t("assistant.quick.wrap_up.label"); }, get hint() { return i18n.t("assistant.quick.wrap_up.hint"); }, icon: Sunset },
  { id: "weekly_review", mode: "weekly_review", get message() { return i18n.t("assistant.quick.weekly_review.message"); }, get label() { return i18n.t("assistant.quick.weekly_review.label"); }, get hint() { return i18n.t("assistant.quick.weekly_review.hint"); }, icon: ClipboardCheck },
  { id: "goal_coach", mode: "goal_coach", get message() { return i18n.t("assistant.quick.goal_coach.message"); }, get label() { return i18n.t("assistant.quick.goal_coach.label"); }, get hint() { return i18n.t("assistant.quick.goal_coach.hint"); }, icon: Trophy },
  { id: "sort_brainstorms", mode: "sort_brainstorms", get message() { return i18n.t("assistant.quick.sort_brainstorms.message"); }, get label() { return i18n.t("assistant.quick.sort_brainstorms.label"); }, get hint() { return i18n.t("assistant.quick.sort_brainstorms.hint"); }, icon: Lightbulb },
  { id: "connect_dots", mode: "connect_dots", get message() { return i18n.t("assistant.quick.connect_dots.message"); }, get label() { return i18n.t("assistant.quick.connect_dots.label"); }, get hint() { return i18n.t("assistant.quick.connect_dots.hint"); }, icon: Waypoints },
];

const COMPOSE_ACTIONS: { draft: string; label: string; icon: ElementType }[] = [
  { get draft() { return i18n.t("assistant.compose.quickAdd.draft"); }, get label() { return i18n.t("assistant.compose.quickAdd.label"); }, icon: Plus },
  { get draft() { return i18n.t("assistant.compose.brainDump.draft"); }, get label() { return i18n.t("assistant.compose.brainDump.label"); }, icon: ListPlus },
  { get draft() { return i18n.t("assistant.compose.breakDown.draft"); }, get label() { return i18n.t("assistant.compose.breakDown.label"); }, icon: ListTree },
  { get draft() { return i18n.t("assistant.compose.remindMe.draft"); }, get label() { return i18n.t("assistant.compose.remindMe.label"); }, icon: BellPlus },
  { get draft() { return i18n.t("assistant.compose.shapeGoal.draft"); }, get label() { return i18n.t("assistant.compose.shapeGoal.label"); }, icon: Target },
  { get draft() { return i18n.t("assistant.compose.edit.draft"); }, get label() { return i18n.t("assistant.compose.edit.label"); }, icon: Pencil }, // "/" immediately opens the picker
];

// Put the most relevant action first for the time of day
function orderByTimeOfDay(actions: AskAction[]) {
  const hour = new Date().getHours();
  const firstId = hour >= 17 ? "wrap_up" : hour < 12 ? "plan_day" : "next_up";
  const first = actions.find((a) => a.id === firstId);
  return first ? [first, ...actions.filter((a) => a.id !== firstId)] : actions;
}

const DRAG_THRESHOLD = 6;
/** The empty page shows this many (most relevant first); the rest are in the chips row once chatting. */
const GRID_LIMIT = 6;
const CHIP_CLASS = "h-8 shrink-0 rounded-full bg-muted/60 px-3 text-xs font-normal text-muted-foreground hover:bg-accent hover:text-accent-foreground";

export function QuickActions({ onAsk, onCompose, disabled, variant = "grid" }: QuickActionsProps) {
  const asks = useMemo(() => orderByTimeOfDay(ASK_ACTIONS), []);
  const isChips = variant === "chips";

  // ---- drag-to-scroll (chips variant only) ----
  const scrollRef = useRef<HTMLDivElement>(null);
  const [moreOnRight, setMoreOnRight] = useState(false);
  const pointerId = useRef<number | null>(null);
  const isDragging = useRef(false);
  const didDrag = useRef(false);
  const startX = useRef(0);
  const startScrollLeft = useRef(0);

  const checkOverflow = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth + 1;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
    setMoreOnRight(hasOverflow && !atEnd);
  }, []);

useEffect(() => {
  if (!isChips) return;
  const el = scrollRef.current;
  if (!el) return;

  el.addEventListener("scroll", checkOverflow, { passive: true });
  const ro = new ResizeObserver(checkOverflow); // fires once on observe() → initial check
  ro.observe(el);

  return () => {
    el.removeEventListener("scroll", checkOverflow);
    ro.disconnect();
  };
}, [isChips, checkOverflow]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerId.current = e.pointerId;
    startX.current = e.clientX;
    startScrollLeft.current = scrollRef.current?.scrollLeft ?? 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || pointerId.current === null) return;
    const delta = e.clientX - startX.current;
    if (!isDragging.current) {
      if (Math.abs(delta) < DRAG_THRESHOLD) return;
      isDragging.current = true;
      didDrag.current = true;
      el.setPointerCapture(e.pointerId);
    }
    el.scrollLeft = startScrollLeft.current - delta;
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (isDragging.current && el?.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    isDragging.current = false;
    pointerId.current = null;
  };

  const handleClickCapture = (e: React.MouseEvent) => {
    if (didDrag.current) {
      e.preventDefault();
      e.stopPropagation();
      didDrag.current = false;
    }
  };

  // ---------------- grid variant ----------------
  if (!isChips) {
    return (
      <div className="w-full max-w-2xl space-y-4">
        <div className="grid grid-cols-2 gap-1 md:grid-cols-3">
          {asks.slice(0, GRID_LIMIT).map(({ id, mode, message, label, hint, icon: Icon }) => (
            <button
              key={id}
              type="button"
              disabled={disabled}
              onClick={() => onAsk(mode, message)}
              className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-start transition-colors hover:bg-accent/60 disabled:pointer-events-none disabled:opacity-50"
            >
              <Icon className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
              <span className="min-w-0">
                <span className="block text-sm text-foreground">{label}</span>
                <span className="hidden truncate text-xs text-muted-foreground sm:block">{hint}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-1.5">
          {COMPOSE_ACTIONS.map(({ draft, label, icon: Icon }) => (
            <Button
              key={label}
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onCompose(draft)}
              className={CHIP_CLASS}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- chips variant ----------------
  return (
    <div
      ref={scrollRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerLeave={endDrag}
      onClickCapture={handleClickCapture}
      className={cn(
        "no-scrollbar flex cursor-grab select-none flex-nowrap justify-start gap-1.5 overflow-x-auto active:cursor-grabbing",
        moreOnRight && "[mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)]"
      )}
      style={{ touchAction: "pan-x" }}
    >
        {asks.map(({ id, mode, message, label, icon: Icon }) => (
          <Button
            key={id}
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => onAsk(mode, message)}
            className={CHIP_CLASS}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </Button>
        ))}
        {COMPOSE_ACTIONS.map(({ draft, label, icon: Icon }) => (
          <Button
            key={label}
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => onCompose(draft)}
            className={CHIP_CLASS}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </Button>
        ))}
    </div>
  );
}