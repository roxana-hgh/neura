import { useState } from "react";
import { useToggleTask } from "@/features/tasks/hooks/useTasks";
import type { Task } from "@/features/tasks/types/task";

/**
 * A task's checkbox: the tick shows (and animates) at once and stays until the list catches up.
 * - `done`: what to draw
 * - `pending`: the request is still on its way (feeds the checkbox's slow-save loader)
 * - `completing`: a tick (not an untick) the list hasn't caught up with yet (strike-through, row fade)
 */
export function useTaskCheck(task: Pick<Task, "id" | "completed">) {
  const { mutate } = useToggleTask();
  const [target, setTarget] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  // the server's value has caught up: drop the local one (so later changes from elsewhere show)
  if (target !== null && !saving && target === task.completed) setTarget(null);
  const optimistic = target !== null && target !== task.completed ? target : null;

  const toggle = (checked: boolean) => {
    if (saving) return;
    setTarget(checked);
    setSaving(true);
    mutate(
      { id: task.id, completed: checked },
      {
        onSuccess: () => setSaving(false),
        onError: () => {
          setSaving(false);
          setTarget(null);
        },
      },
    );
  };

  return {
    done: optimistic ?? task.completed,
    pending: saving,
    completing: optimistic === true,
    toggle,
  };
}
