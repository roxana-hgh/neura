import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Habit } from "@/features/habits/types/habit";
import { useTranslation } from "react-i18next";

export interface HabitActions {
  onEdit: (habit: Habit) => void;
  onDelete: (habit: Habit) => void;
}

export function HabitMenu({ habit, onEdit, onDelete }: { habit: Habit } & HabitActions) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          className="shrink-0 text-muted-foreground cursor-pointer"
          aria-label={t("habits.actionsFor", { title: habit.title })}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem onSelect={() => onEdit(habit)}>
          <Pencil className="size-3.5" /> {t("common.edit")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(habit)}>
          <Trash2 className="size-3.5" /> {t("common.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
