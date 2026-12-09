import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { AlarmClock, CalendarCheck, CalendarClock, Flame, Plus, Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/shared/PageHeader";
import StatTile from "@/components/shared/StatTile";
import { useSession } from "@/lib/auth-client";
import type { Task } from "@/features/tasks/types/task";
import AddNewTask from "@/features/tasks/components/AddTask";
import TaskDetail from "@/features/tasks/components/TaskDetail";
import { useHabits } from "@/features/habits/hooks/useHabits";
import HabitHeatmapCard from "@/features/habits/components/HabitHeatmapCard";
import type { CalendarEvent, EventOccurrence } from "@/features/events/types/event";
import { EventDetailsDialog } from "@/features/events/components/EventDetailsDialog";
import { EventFormDialog } from "@/features/events/components/EventFormDialog";
import { formatClock } from "@/features/events/lib/eventTime";
import { useDashboardAgenda } from "@/features/dashboard/hooks/useDashboardAgenda";
import AIBriefing from "@/features/dashboard/components/AIBriefing";
import TodayTimeline from "@/features/dashboard/components/TodayTimeline";
import PriorityTasks from "@/features/dashboard/components/PriorityTasks";
import UpcomingCard from "@/features/dashboard/components/UpcomingCard";
import LifeReminders from "@/features/dashboard/components/LifeReminders";
import ActiveLists from "@/features/dashboard/components/ActiveLists";
import IntentionsCard from "@/features/dashboard/components/IntentionsCard";
import GoalsCard from "@/features/dashboard/components/GoalsCard";
import WeeklyOverviewChart from "@/features/dashboard/components/WeeklyOverviewChart";

function getGreetingKey() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "dashboard.greeting.morning";
  if (hour >= 12 && hour < 17) return "dashboard.greeting.afternoon";
  if (hour >= 17 && hour < 21) return "dashboard.greeting.evening";
  return "dashboard.greeting.night";
}

function Dashboard() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const agenda = useDashboardAgenda();
  const { summary, timeline, now, loading } = agenda;
  const { data: habitsData, isPending: habitsPending } = useHabits("week", now);

  // one task / event dialog for every card, read from the live data so it updates after edits
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskId, setTaskId] = useState<Task["id"] | null>(null);
  const selectedTask = agenda.tasks.find((task) => task.id === taskId);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsOf, setDetailsOf] = useState<EventOccurrence | null>(null);
  const [eventFormOpen, setEventFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const openTask = (task: Task) => {
    setTaskId(task.id);
    setTaskOpen(true);
  };
  const openEvent = (occurrence: EventOccurrence) => {
    setDetailsOf(occurrence);
    setDetailsOpen(true);
  };
  const editEvent = (event: CalendarEvent) => {
    setDetailsOpen(false);
    setEditingEvent(event);
    setEventFormOpen(true);
  };
  const addEvent = () => {
    setEditingEvent(null);
    setEventFormOpen(true);
  };

  const habitsToday = useMemo(() => {
    if (!habitsData) return { done: 0, total: 0 };
    const active = habitsData.habits.filter(
      (h) => h.startKey <= habitsData.today && (h.lastKey === null || h.lastKey >= habitsData.today),
    );
    return { done: active.filter((h) => h.doneToday).length, total: active.length };
  }, [habitsData]);

  const tasksLeft = summary.tasksTotal - summary.tasksDone;
  const nextEvent = timeline.items.find((i) => i.kind === "event" && i.start > now);
  const firstName = session?.user.name?.split(" ")[0];

  return (
    <div className="flex flex-col gap-5 pb-20">
      <PageHeader
        eyebrow={format(now, "EEEE, MMMM d")}
        title={
          firstName
            ? t("dashboard.greeting.withName", { greeting: t(getGreetingKey()), name: firstName })
            : t(getGreetingKey())
        }
        actions={
          <>
            <Button asChild size="sm" variant="outline">
              <Link to="/focus">
                <Timer /> {t("dashboard.focus")}
              </Link>
            </Button>
            <AddNewTask
              trigger={
                <Button type="button" size="sm">
                  <Plus /> {t("dashboard.newTask")}
                </Button>
              }
            />
          </>
        }
      />

      {/* AI briefing: Neura's main entry point, always first */}
      <AIBriefing />
      <IntentionsCard />

      {/* Today at a glance */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          isLoading={loading.tasks}
          icon={<CalendarCheck className="size-3.5 text-primary" />}
          label={t("dashboard.stats.dueToday")}
          value={
            <>
              {tasksLeft}
              {summary.tasksTotal > 0 && <span className="text-sm font-normal text-muted-foreground">/{summary.tasksTotal}</span>}
            </>
          }
          hint={tasksLeft ? t("dashboard.stats.dueTodayHint") : t("dashboard.stats.nothingDue")}
        />
        <StatTile
          isLoading={loading.tasks}
          icon={<AlarmClock className="size-3.5 text-rose-500" />}
          label={t("dashboard.stats.overdue")}
          value={<span className={summary.overdue ? "text-rose-600 dark:text-rose-400" : undefined}>{summary.overdue}</span>}
          hint={summary.overdue ? t("dashboard.stats.overdueHint") : t("dashboard.stats.onTrack")}
        />
        <StatTile
          isLoading={loading.events}
          icon={<CalendarClock className="size-3.5 text-sky-500" />}
          label={t("dashboard.stats.eventsToday")}
          value={summary.events}
          hint={
            nextEvent
              ? t("dashboard.stats.nextEventAt", { time: formatClock(nextEvent.start) })
              : summary.events
                ? t("dashboard.stats.eventsLater")
                : t("dashboard.stats.noEvents")
          }
        />
        <StatTile
          isLoading={habitsPending}
          icon={<Flame className="size-3.5 text-orange-500" />}
          label={t("dashboard.stats.habitsToday")}
          value={
            <>
              {habitsToday.done}
              <span className="text-sm font-normal text-muted-foreground">/{habitsToday.total}</span>
            </>
          }
          hint={
            habitsToday.total > 0 && habitsToday.done === habitsToday.total
              ? t("dashboard.stats.allDone")
              : t("dashboard.stats.checkedIn")
          }
        />
      </div>

      {/* Today: the clock, and what needs doing */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <TodayTimeline
          timeline={timeline}
          now={now}
          isLoading={loading.tasks || loading.events || loading.reminders}
          onOpenTask={openTask}
          onOpenEvent={openEvent}
          onAddEvent={addEvent}
          className="md:col-span-2"
        />
        <PriorityTasks items={agenda.priority} isLoading={loading.tasks} />
      </div>

      {/* The coming days, and life admin */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <UpcomingCard
          days={agenda.upcoming}
          isLoading={loading.tasks || loading.events}
          onOpenTask={openTask}
          onOpenEvent={openEvent}
        />
        <LifeReminders items={agenda.life} isLoading={loading.tasks || loading.reminders} onOpenTask={openTask} />
      </div>

      <ActiveLists tasks={agenda.tasks} />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <GoalsCard />
        <HabitHeatmapCard />
        <WeeklyOverviewChart />
      </div>

      {selectedTask && <TaskDetail task={selectedTask} open={taskOpen} onOpenChange={setTaskOpen} />}
      <EventDetailsDialog open={detailsOpen} onOpenChange={setDetailsOpen} occurrence={detailsOf} onEdit={editEvent} />
      <EventFormDialog open={eventFormOpen} onOpenChange={setEventFormOpen} event={editingEvent} />
    </div>
  );
}

export default Dashboard;
