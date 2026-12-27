import type { ElementType } from "react";
import { useTranslation } from "react-i18next";
import {
  AlarmClock,
  BellPlus,
  CalendarCheck,
  CalendarRange,
  ClipboardCheck,
  Flame,
  Lightbulb,
  ListPlus,
  ListTree,
  Pencil,
  Plus,
  Sunset,
  Target,
  Trophy,
  Waypoints,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AssistantMode } from "@/features/assistant/lib/modes";
import i18n from "@/i18n/i18n";

interface ShortcutsMenuProps {
  onAsk: (mode: AssistantMode, message: string) => void;
  onCompose: (draft: string) => void;
  disabled?: boolean;
}

interface AskAction {
  id: string;
  mode: AssistantMode;
  message: string; // shown as the user's bubble
  label: string;
  icon: ElementType;
}

const ASK_ACTIONS: AskAction[] = [
  { id: "plan_day", mode: "plan_day", get message() { return i18n.t("assistant.quick.plan_day.message"); }, get label() { return i18n.t("assistant.quick.plan_day.label"); }, icon: CalendarCheck },
  { id: "next_up", mode: "next_up", get message() { return i18n.t("assistant.quick.next_up.message"); }, get label() { return i18n.t("assistant.quick.next_up.label"); }, icon: Target },
  { id: "reschedule_overdue", mode: "reschedule_overdue", get message() { return i18n.t("assistant.quick.reschedule_overdue.message"); }, get label() { return i18n.t("assistant.quick.reschedule_overdue.label"); }, icon: AlarmClock },
  { id: "plan_week", mode: "plan_week", get message() { return i18n.t("assistant.quick.plan_week.message"); }, get label() { return i18n.t("assistant.quick.plan_week.label"); }, icon: CalendarRange },
  { id: "habit_checkin", mode: "habit_checkin", get message() { return i18n.t("assistant.quick.habit_checkin.message"); }, get label() { return i18n.t("assistant.quick.habit_checkin.label"); }, icon: Flame },
  { id: "wrap_up", mode: "wrap_up", get message() { return i18n.t("assistant.quick.wrap_up.message"); }, get label() { return i18n.t("assistant.quick.wrap_up.label"); }, icon: Sunset },
  { id: "weekly_review", mode: "weekly_review", get message() { return i18n.t("assistant.quick.weekly_review.message"); }, get label() { return i18n.t("assistant.quick.weekly_review.label"); }, icon: ClipboardCheck },
  { id: "goal_coach", mode: "goal_coach", get message() { return i18n.t("assistant.quick.goal_coach.message"); }, get label() { return i18n.t("assistant.quick.goal_coach.label"); }, icon: Trophy },
  { id: "sort_brainstorms", mode: "sort_brainstorms", get message() { return i18n.t("assistant.quick.sort_brainstorms.message"); }, get label() { return i18n.t("assistant.quick.sort_brainstorms.label"); }, icon: Lightbulb },
  { id: "connect_dots", mode: "connect_dots", get message() { return i18n.t("assistant.quick.connect_dots.message"); }, get label() { return i18n.t("assistant.quick.connect_dots.label"); }, icon: Waypoints },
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

/** Ready-made requests (sent at once), and drafts to finish in the composer. */
export function ShortcutsMenu({ onAsk, onCompose, disabled }: ShortcutsMenuProps) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={t("assistant.page.shortcuts")} title={t("assistant.page.shortcuts")} className="text-muted-foreground">
          <Zap />
        </Button>
      </DropdownMenuTrigger>
      {/* a draft puts the focus in the composer, so the menu must not take it back */}
      <DropdownMenuContent side="top" align="start" className="max-h-[min(26rem,60dvh)] w-60 overflow-y-auto" onCloseAutoFocus={(e) => e.preventDefault()}>
        {orderByTimeOfDay(ASK_ACTIONS).map(({ id, mode, message, label, icon: Icon }) => (
          <DropdownMenuItem key={id} onSelect={() => onAsk(mode, message)}>
            <Icon /> {label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        {COMPOSE_ACTIONS.map(({ draft, label, icon: Icon }) => (
          <DropdownMenuItem key={label} onSelect={() => onCompose(draft)}>
            <Icon /> {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
