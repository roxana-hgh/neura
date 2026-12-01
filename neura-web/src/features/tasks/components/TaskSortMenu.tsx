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

const options: {
  value: TaskViewMode;
  label: string;
  hint: string;
  Icon: typeof CalendarDays;
}[] = [
  { value: "sorted", label: "Due date", hint: "Soonest first", Icon: ArrowDownWideNarrow },
  { value: "grouped", label: "Date groups", hint: "Today, Tomorrow, …", Icon: CalendarDays },
  { value: "custom", label: "Custom", hint: "Drag to reorder", Icon: GripVertical },
];

/** Picks how the task list is ordered. "Custom" turns on drag-and-drop for open tasks. */
function TaskSortMenu() {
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
          aria-label={`Sort: ${active.label}`}
          className="cursor-pointer gap-1.5 px-2.5"
        >
          <active.Icon className="size-3.5" />
          <span className="hidden text-xs sm:inline">{active.label}</span>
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
              <span className="block text-sm leading-tight">{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
            <Check className={cn("size-4 shrink-0", value !== viewMode && "opacity-0")} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default TaskSortMenu;
