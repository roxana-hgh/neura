import { useState } from "react";
import { AlarmClock, BellOff, CalendarClock, CheckCheck, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/shared/EmptyState";
import PageHeader from "@/components/shared/PageHeader";
import StatTile from "@/components/shared/StatTile";
import { ReminderFormDialog } from "@/features/reminders/components/ReminderFormDialog";
import { ReminderList } from "@/features/reminders/components/ReminderList";
import { ReminderQuickAdd } from "@/features/reminders/components/ReminderQuickAdd";
import { useReminderCounts } from "@/features/reminders/hooks/useReminders";
import type { ReminderView } from "@/features/reminders/types/reminder";
import { useTranslation } from "react-i18next";

type Tab = Extract<ReminderView, "upcoming" | "snoozed" | "done">;

const EMPTY = {
  upcoming: {
    icon: CalendarClock,
    title: "reminders.page.emptyUpcoming",
    description: "reminders.page.emptyUpcomingHint",
  },
  snoozed: { icon: BellOff, title: "reminders.page.emptySnoozed", description: "reminders.page.emptySnoozedHint" },
  done: { icon: CheckCheck, title: "reminders.page.emptyDone", description: "reminders.page.emptyDoneHint" },
} as const satisfies Record<Tab, object>;

export function RemindersPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [createOpen, setCreateOpen] = useState(false);
  const { data: counts, isLoading } = useReminderCounts();
  const empty = EMPTY[tab];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("reminders.page.eyebrow")}
        title={t("reminders.page.title")}
        description={t("reminders.page.description")}
        actions={

          <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus /> {t("reminders.page.newReminder")}
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
        <StatTile
          isLoading={isLoading}
          icon={<AlarmClock className="size-3.5 text-rose-500" />}
          label={t("reminders.page.overdue")}
          value={counts?.overdue ?? 0}
          hint={counts?.overdue ? t("reminders.page.overdueHint") : t("reminders.page.allCaughtUp")}
        />
        <StatTile
          isLoading={isLoading}
          icon={<CalendarClock className="size-3.5 text-primary" />}
          label={t("reminders.page.laterToday")}
          value={counts?.today ?? 0}
        />
        <StatTile
          isLoading={isLoading}
          icon={<BellOff className="size-3.5 text-amber-500" />}
          label={t("reminders.page.snoozed")}
          value={counts?.snoozed ?? 0}
        />
      </div>

      <ReminderQuickAdd />

      <section className="rounded-xl border border-border bg-card p-2 sm:p-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="mb-2 px-1">
          <TabsList>
            <TabsTrigger value="upcoming" className="text-xs">{t("reminders.page.upcoming")}</TabsTrigger>
            <TabsTrigger value="snoozed" className="gap-1.5 text-xs">
              {t("reminders.page.snoozed")}
              {!!counts?.snoozed && <span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums">{counts.snoozed}</span>}
            </TabsTrigger>
            <TabsTrigger value="done" className="text-xs">{t("reminders.page.done")}</TabsTrigger>
          </TabsList>
        </Tabs>

        <ReminderList
          key={tab}
          view={tab}
          grouped={tab === "upcoming"}
          empty={<EmptyState compact icon={empty.icon} title={t(empty.title)} description={t(empty.description)} />}
        />
      </section>

      <ReminderFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
