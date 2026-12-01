import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { Task } from "@/features/tasks/types/task";
import TaskListItem from "@/features/tasks/components/task-list/TaskListItem";
import { useReorderTasks } from "@/features/tasks/hooks/useTasks";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface Iprops {
  tasks: Task[];
}

/**
 * The open tasks in manual order ("Custom" sort). Each row gets a grip handle — the only thing
 * that starts a drag, so tapping or clicking a task still opens it. Dropping saves the new order.
 */
function SortableTaskList({ tasks }: Iprops) {
  const { mutate: reorder } = useReorderTasks();
  /** The order shown while the server catches up; null = whatever the query returns */
  const [pending, setPending] = useState<string[] | null>(null);

  const sensors = useSensors(
    // a small threshold, so a tap on the handle doesn't count as a drag
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byId = new Map(tasks.map((t) => [String(t.id), t]));
  const ids = tasks.map((t) => String(t.id));
  // the optimistic order is dropped as soon as the list itself changes (task added, completed, …)
  const items =
    pending && pending.length === ids.length && pending.every((id) => byId.has(id)) ? pending : ids;

  const dragEndHandler = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const next = arrayMove(items, items.indexOf(String(active.id)), items.indexOf(String(over.id)));
    setPending(next);
    reorder(next, { onSettled: () => setPending(null) });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      onDragEnd={dragEndHandler}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {items.map((id) => {
          const task = byId.get(id);
          return task ? <SortableTaskRow key={id} task={task} /> : null;
        })}
      </SortableContext>
    </DndContext>
  );
}

function SortableTaskRow({ task }: { task: Task }) {
  const { t } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: String(task.id) });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "rounded-lg",
        isDragging && "relative z-10 bg-card shadow-lg ring-1 ring-border",
      )}
    >
      <TaskListItem
        task={task}
        dragHandle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            aria-label={t("tasks.sort.reorder", { title: task.title })}
            className={cn(
              "flex h-5 shrink-0 cursor-grab touch-none items-center rounded text-muted-foreground/60",
              "transition-opacity hover:text-foreground focus-visible:opacity-100 active:cursor-grabbing",
              "sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
              isDragging && "cursor-grabbing text-foreground sm:opacity-100",
            )}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
        }
      />
    </div>
  );
}

export default SortableTaskList;
