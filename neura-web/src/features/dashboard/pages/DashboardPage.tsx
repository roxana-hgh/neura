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
import HabitHeatmapCard from "@/features/habits/components/HabitHeatmapCard";
import type { CalendarEvent, EventOccurrence } from "@/features/events/types/event";
import { EventDetailsDialog } from "@/features/events/components/EventDetailsDialog";
import { EventFormDialog } from "@/features/events/components/EventFormDialog";
import { useDashboardAgenda } from "@/features/dashboard/hooks/useDashboardAgenda";
import AIBriefing from "@/features/dashboard/components/AIBriefing";
import DashboardHero from "@/features/dashboard/components/DashboardHero";
import { habitsToday } from "@/features/dashboard/utils/agenda";
import TodayPanel from "@/features/dashboard/components/TodayPanel";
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

  const firstName = session?.user.name?.split(" ")[0];

  return (
    <div className="flex flex-col gap-4 pb-20 md:gap-5">
      <DashboardHero
        title={
          firstName
            ? t("dashboard.greeting.withName", { greeting: t(getGreetingKey()), name: firstName })
            : t(getGreetingKey())
        }
        date={format(now, "EEEE, MMMM d")}
        summary={summary}
        habits={habitsToday(habitsData)}
        loading={{ tasks: loading.tasks, habits: habitsPending }}
        actions={
          <>
            <AddNewTask
              trigger={
                <Button type="button" size="sm">
                  <Plus /> {t("dashboard.newTask")}
                </Button>
              }
            />
            <Button asChild size="sm" variant="outline">
              <Link to="/focus">
                <Timer /> {t("dashboard.focus")}
              </Link>
            </Button>
          </>
        }
      />

      {/* AI briefing: Neura's main entry point, always first */}
      <AIBriefing />

      {/* The day in one look: now / next, the numbers, the hours, habit check-ins */}
      <TodayPanel
        timeline={timeline}
        summary={summary}
        now={now}
        habits={habitsData}
        loading={{ tasks: loading.tasks, agenda: loading.tasks || loading.events || loading.reminders, habits: habitsPending }}
        onOpenTask={openTask}
        onOpenEvent={openEvent}
      />

      <IntentionsCard />

      {/* Today in detail: the clock, and what needs doing */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-5 lg:grid-cols-12">
        <TodayTimeline
          timeline={timeline}
          now={now}
          isLoading={loading.tasks || loading.events || loading.reminders}
          onOpenTask={openTask}
          onOpenEvent={openEvent}
          onAddEvent={addEvent}
          className="md:col-span-3 lg:col-span-7"
        />
        <PriorityTasks items={agenda.priority} isLoading={loading.tasks} className="md:col-span-2 lg:col-span-5" />
      </div>

      {/* The coming days, and life admin */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <UpcomingCard
          days={agenda.upcoming}
          isLoading={loading.tasks || loading.events}
          onOpenTask={openTask}
          onOpenEvent={openEvent}
        />
        <LifeReminders items={agenda.life} isLoading={loading.tasks || loading.reminders} onOpenTask={openTask} />
      </div>

      <ActiveLists tasks={agenda.tasks} />

      {/* The longer view: goals, habits, focus */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <GoalsCard />
        <HabitHeatmapCard />
        <WeeklyOverviewChart className="md:col-span-2 lg:col-span-1" />
      </div>

      {selectedTask && <TaskDetail task={selectedTask} open={taskOpen} onOpenChange={setTaskOpen} />}
      <EventDetailsDialog open={detailsOpen} onOpenChange={setDetailsOpen} occurrence={detailsOf} onEdit={editEvent} />
      <EventFormDialog open={eventFormOpen} onOpenChange={setEventFormOpen} event={editingEvent} />
    </div>
  );
}

export default Dashboard;
