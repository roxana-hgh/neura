import { useMemo } from "react";
import { format } from "date-fns";
import type { MentionItem } from "@/features/assistant/lib/mentionItems";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { useHabits } from "@/features/habits/hooks/useHabits";
import type { Habit } from "@/features/habits/types/habit";
import { useGoals } from "@/features/goals/hooks/useGoals";
import { useNotes } from "@/features/notes/hooks/useNotes";
import { useReminders } from "@/features/reminders/hooks/useReminders";
import { useBrainstorms } from "@/features/brainstorms/hooks/useBrainstorms";

/** Everything the "/" picker offers. */
export function useMentionItems(): MentionItem[] {
  const { data: tasksData } = useTasks();
  const { data: habitsData } = useHabits("all", new Date());
  const { data: goalsData } = useGoals();
  const { notes } = useNotes();
  const { data: remindersData } = useReminders("upcoming");
  const { data: brainstormsData } = useBrainstorms("inbox");

  return useMemo<MentionItem[]>(() => {
    const tasks = tasksData ?? [];
    const habits: Habit[] = habitsData?.habits ?? [];

    const taskItems: MentionItem[] = [...tasks]
      .sort((a, b) => Number(a.completed) - Number(b.completed)) // open tasks first
      .map((t) => ({
        id: String(t.id),
        title: t.title,
        type: "task" as const,
        meta: t.completed
          ? "done"
          : [t.priority, t.due_date && format(new Date(t.due_date), "MMM d")]
            .filter(Boolean)
            .join(" · "),
      }));

    const habitItems: MentionItem[] = habits
      .filter((h) => !h.isArchived)
      .map((h) => ({ id: h.id, title: h.title, type: "habit" as const, meta: "habit" }));

    const goalItems: MentionItem[] = (goalsData ?? []).map((g) => ({
      id: g.id, title: g.title, type: "goal" as const, meta: `${g.progress}%`,
    }));
    const noteItems: MentionItem[] = notes.map((n) => ({
      id: String(n.id), title: n.title, type: "note" as const, meta: "note",
    }));
    const reminderItems: MentionItem[] = (remindersData ?? []).map((r) => ({
      id: r.id, title: r.title, type: "reminder" as const, meta: format(new Date(r.nextAt), "MMM d, HH:mm"),
    }));
    const brainstormItems: MentionItem[] = (brainstormsData ?? []).map((b) => ({
      id: b.id, title: b.content.split("\n")[0].slice(0, 80), type: "brainstorm" as const, meta: "idea",
    }));

    return [...taskItems, ...habitItems, ...goalItems, ...noteItems, ...reminderItems, ...brainstormItems];
  }, [tasksData, habitsData, goalsData, notes, remindersData, brainstormsData]);
}
