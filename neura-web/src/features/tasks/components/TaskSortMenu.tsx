import { ArrowDownWideNarrow, CalendarDays, Check, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
import type { TaskViewMode } from "@/features/tasks/utils/groupTasks";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

const options: {
  value: TaskViewMode;
  label: "tasks.sort.dueDate" | "tasks.sort.groups" | "tasks.sort.custom";
  hint: "tasks.sort.dueDateHint" | "tasks.sort.groupsHint" | "tasks.sort.customHint";
  Icon: typeof CalendarDays;
}[] = [
  { value: "sorted", label: "tasks.sort.dueDate", hint: "tasks.sort.dueDateHint", Icon: ArrowDownWideNarrow },
  { value: "grouped", label: "tasks.sort.groups", hint: "tasks.sort.groupsHint", Icon: CalendarDays },
  { value: "custom", label: "tasks.sort.custom", hint: "tasks.sort.customHint", Icon: GripVertical },
];

/** Picks how the task list is ordered. "Custom" turns on drag-and-drop for open tasks. */
function TaskSortMenu() {
  const { t } = useTranslation();
  const viewMode = useTasksStore((s) => s.viewMode);
  const setViewMode = useTasksStore((s) => s.setViewMode);

  const active = options.find((o) => o.value === viewMode) ?? options[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={t("tasks.sort.label", { mode: t(active.label) })}
          className="cursor-pointer gap-1.5 px-2.5"
        >
          <active.Icon className="size-3.5" />
          <span className="hidden text-xs sm:inline">{t(active.label)}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {options.map(({ value, label, hint, Icon }) => (
          <DropdownMenuItem
            key={value}
            onSelect={() => setViewMode(value)}
            className="cursor-pointer gap-2.5"
          >
            <Icon className="size-4 text-muted-foreground" />
            <span className="min-w-0 grow">
              <span className="block text-sm leading-tight">{t(label)}</span>
              <span className="block text-xs text-muted-foreground">{t(hint)}</span>
            </span>
            <Check className={cn("size-4 shrink-0", value !== viewMode && "opacity-0")} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default TaskSortMenu;
