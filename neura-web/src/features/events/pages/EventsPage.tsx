import { useState } from "react";
import { CalendarClock, CalendarDays, CalendarRange, History, Plus, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/shared/EmptyState";
import PageHeader from "@/components/shared/PageHeader";
import StatTile from "@/components/shared/StatTile";
import { EventFormDialog } from "@/features/events/components/EventFormDialog";
import { EventItem } from "@/features/events/components/EventItem";
import { useEvents } from "@/features/events/hooks/useEvents";
import { dayLabel, formatClock, groupByNextDay, isHappening, startingWithin } from "@/features/events/lib/eventTime";
import type { CalendarEvent, EventView } from "@/features/events/types/event";

function ListSkeleton() {
  return (
    <div className="space-y-2 p-1">
      {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-muted/60" />)}
    </div>
  );
}

export function EventsPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<EventView>("upcoming");
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const upcoming = useEvents("upcoming");
  const past = useEvents("past", tab === "past");
  const list = tab === "upcoming" ? upcoming : past;

  const events = upcoming.data ?? [];
  const today = startingWithin(events, 1);
  const todayAhead = today.filter((e) => new Date(e.nextEnd!) > new Date()).length;
  const next = events.find((e) => !isHappening(new Date(e.nextStart!), new Date(e.nextEnd!)));

  const openNew = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (e: CalendarEvent) => { setEditing(e); setFormOpen(true); };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("events.page.eyebrow")}
        title={t("events.page.title")}
        description={t("events.page.description")}
        actions={
          <Button type="button" size="sm" onClick={openNew}>
            <Plus /> {t("events.page.newEvent")}
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
        <StatTile
          isLoading={upcoming.isLoading}
          icon={<CalendarDays className="size-3.5 text-primary" />}
          label={t("events.page.today")}
          value={today.length}
          hint={today.length ? t("events.page.todayHint", { count: todayAhead }) : t("events.page.nothingToday")}
        />
        <StatTile
          isLoading={upcoming.isLoading}
          icon={<CalendarRange className="size-3.5 text-violet-500" />}
          label={t("events.page.week")}
          value={startingWithin(events, 7).length}
        />
        <StatTile
          isLoading={upcoming.isLoading}
          icon={<Sparkles className="size-3.5 text-amber-500" />}
          label={t("events.page.nextUp")}
          value={<span className="block truncate text-base" dir="auto">{next ? next.title : t("events.page.nothingNext")}</span>}
          hint={next ? `${dayLabel(new Date(next.nextStart!))}${next.allDay ? "" : ` · ${formatClock(new Date(next.nextStart!))}`}` : undefined}
        />
      </div>

      <section className="rounded-xl border border-border bg-card p-2 sm:p-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as EventView)} className="mb-2 px-1">
          <TabsList>
            <TabsTrigger value="upcoming" className="gap-1.5 text-xs">
              {t("events.page.upcoming")}
              {!!events.length && <span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums">{events.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="past" className="text-xs">{t("events.page.past")}</TabsTrigger>
          </TabsList>
        </Tabs>

        {list.isLoading ? (
          <ListSkeleton />
        ) : !list.data?.length ? (
          tab === "upcoming" ? (
            <EmptyState
              compact
              icon={CalendarClock}
              title={t("events.page.emptyUpcoming")}
              description={t("events.page.emptyUpcomingHint")}
              action={<Button type="button" size="sm" variant="outline" onClick={openNew}><Plus /> {t("events.page.newEvent")}</Button>}
            />
          ) : (
            <EmptyState compact icon={History} title={t("events.page.emptyPast")} description={t("events.page.emptyPastHint")} />
          )
        ) : tab === "upcoming" ? (
          <div className="space-y-3">
            {groupByNextDay(list.data).map((g) => (
              <div key={g.key}>
                <h3 className="px-2 pb-1 pt-1 text-xs font-semibold text-muted-foreground sm:px-3">{dayLabel(g.day)}</h3>
                {g.events.map((e) => <EventItem key={e.id} event={e} onEdit={openEdit} />)}
              </div>
            ))}
          </div>
        ) : (
          list.data.map((e) => <EventItem key={e.id} event={e} onEdit={openEdit} past />)
        )}
      </section>

      <EventFormDialog open={formOpen} onOpenChange={setFormOpen} event={editing} />
    </div>
  );
}
