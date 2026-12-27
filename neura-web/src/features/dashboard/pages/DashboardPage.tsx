import { useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Plus, Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import type { Task } from "@/features/tasks/types/task";
import AddNewTask from "@/features/tasks/components/AddTask";
import TaskDetail from "@/features/tasks/components/TaskDetail";
import { useHabits } from "@/features/habits/hooks/useHabits";
import { useGoals } from "@/features/goals/hooks/useGoals";
import type { CalendarEvent, EventOccurrence } from "@/features/events/types/event";
import { EventDetailsDialog } from "@/features/events/components/EventDetailsDialog";
import { EventFormDialog } from "@/features/events/components/EventFormDialog";
import { stateOf, useDashboardAgenda } from "@/features/dashboard/hooks/useDashboardAgenda";
import { eventsAhead, habitsOfToday } from "@/features/dashboard/utils/agenda";
import TodayHeader, { type Glance } from "@/features/dashboard/components/TodayHeader";
import DailyBriefing from "@/features/dashboard/components/DailyBriefing";
import PriorityTasks from "@/features/dashboard/components/PriorityTasks";
import TodayTimeline from "@/features/dashboard/components/TodayTimeline";
import HabitsToday from "@/features/dashboard/components/HabitsToday";
import Upcoming from "@/features/dashboard/components/Upcoming";
import GoalsOverview from "@/features/dashboard/components/GoalsOverview";
import QuickAccess from "@/features/dashboard/components/QuickAccess";

function getGreetingKey(hour: number) {
  if (hour >= 5 && hour < 12) return "dashboard.greeting.morning";
  if (hour >= 12 && hour < 17) return "dashboard.greeting.afternoon";
  if (hour >= 17 && hour < 21) return "dashboard.greeting.evening";
  return "dashboard.greeting.night";
}

/** Today: what's happening, what deserves attention, and what to do next. */
function Dashboard() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const agenda = useDashboardAgenda();
  const { now, timeline, priorities, tasks, tasksState, eventsState, remindersState } = agenda;
  const habitsQuery = useHabits("week", now);
  const habitsState = stateOf(habitsQuery);
  const habits = habitsOfToday(habitsQuery.data);
  const goalsQuery = useGoals(false);
  const goalsState = stateOf(goalsQuery);
  const goals = goalsQuery.data ?? [];

  // one task / event dialog for every section, read from the live data so it updates after edits
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskId, setTaskId] = useState<Task["id"] | null>(null);
  const selectedTask = tasks.find((task) => task.id === taskId);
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

  const firstName = session?.user.name?.split(" ")[0];
  const greeting = t(getGreetingKey(now.getHours()));

  // open tasks still due today; events on now or still to come; habits checked in
  const dueToday = priorities.filter((p) => p.reason === "today").length;
  const eventsLeft = eventsAhead(timeline, now).length + timeline.allDay.length;
  const habitsDone = habits.filter((h) => h.doneToday).length;
  const glance: Glance[] = [];
  if (dueToday) glance.push({ key: "tasks", text: t("dashboard.glance.tasks", { count: dueToday }), hint: t("dashboard.glance.tasksHint"), to: "/tasks" });
  if (eventsLeft) glance.push({ key: "events", text: t("dashboard.glance.events", { count: eventsLeft }), hint: t("dashboard.glance.eventsHint"), to: "/calendar" });
  if (habits.length) glance.push({ key: "habits", text: t("dashboard.glance.habits", { done: habitsDone, total: habits.length }), hint: t("dashboard.glance.habitsHint"), to: "/habits" });

  const known = [tasksState, eventsState].every((s) => !s.failed);
  const hasContent = tasks.some((task) => !task.completed) || timeline.items.length + timeline.allDay.length + agenda.upcoming.length + habits.length > 0 || goals.some((g) => g.status === "active");

  return (
    <div className="space-y-4">
      <TodayHeader
        greeting={firstName ? t("dashboard.greeting.withName", { greeting, name: firstName }) : greeting}
        date={format(now, "EEEE, MMMM d")}
        glance={glance}
        loading={tasksState.loading || eventsState.loading || habitsState.loading}
        quiet={known ? t("dashboard.glance.quiet") : null}
        actions={
          <>
            <AddNewTask trigger={<Button type="button" size="sm"><Plus /> {t("dashboard.newTask")}</Button>} />
            <Button asChild size="sm" variant="outline">
              <Link to="/focus"><Timer /> {t("dashboard.focus")}</Link>
            </Button>
          </>
        }
      />

      <DailyBriefing agenda={agenda} goals={goals} goalsReady={!goalsState.loading && !habitsState.loading} hasContent={hasContent} onOpenTask={openTask} onOpenEvent={openEvent} />

      {/* One grid: the cards of a row share their top and bottom edge. A single column below lg, in this order */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-12 [&>*]:lg:col-span-5 [&>*:nth-child(odd)]:lg:col-span-7 [&>*:last-child:nth-child(odd)]:lg:col-span-12">
        <PriorityTasks items={priorities} shown={agenda.shown} hasTasks={tasks.some((task) => !task.completed)} state={tasksState} now={now} onOpenTask={openTask} />
        <TodayTimeline timeline={timeline} now={now} state={eventsState} onOpenTask={openTask} onOpenEvent={openEvent} onAddEvent={addEvent} />
        <HabitsToday data={habitsQuery.data} state={habitsState} />
        <Upcoming items={agenda.upcoming} states={[eventsState, tasksState, remindersState]} onOpenTask={openTask} onOpenEvent={openEvent} />
        <GoalsOverview goals={goals} state={goalsState} />
        <QuickAccess tasks={tasks} />
      </div>

      {selectedTask && <TaskDetail task={selectedTask} open={taskOpen} onOpenChange={setTaskOpen} />}
      <EventDetailsDialog open={detailsOpen} onOpenChange={setDetailsOpen} occurrence={detailsOf} onEdit={editEvent} />
      <EventFormDialog open={eventFormOpen} onOpenChange={setEventFormOpen} event={editingEvent} />
    </div>
  );
}

export default Dashboard;
