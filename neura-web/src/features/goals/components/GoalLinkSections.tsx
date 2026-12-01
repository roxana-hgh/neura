import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { format, isPast, isToday, parseISO } from "date-fns";
import {
  ArrowUpDown, ArrowUpRight, Bell, ChevronDown, CircleCheckBig, Folder, Layers, Link2, ListTodo, MoreHorizontal, Pencil,
  Plus, StickyNote, Trash2, Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Toggle } from "@/components/ui/toggle";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import AlertDialog from "@/components/shared/AlertDialog";
import EmptyState from "@/components/shared/EmptyState";
import SectionCard from "@/components/shared/SectionCard";
import { ReminderFormDialog } from "@/features/reminders/components/ReminderFormDialog";
import {
  useCreateGoalTask, useDeleteGoalTask, useGoalLink, useGoalLinkOptions, useSetGoalTaskVisibility, useToggleGoalTask,
} from "@/features/goals/hooks/useGoals";
import { GoalTaskDialog } from "@/features/goals/components/GoalTaskDialog";
import { useGoalTasksViewStore } from "@/features/goals/stores/goalTasksViewStore";
import type { GoalDetail, GoalNote, GoalTask } from "@/features/goals/types/goal";
import { TASK_PRIORITY_STYLES } from "@/features/goals/utils/goalStyles";
import { GOAL_TASK_SORTS, groupGoalTasks, sortGoalTasks } from "@/features/goals/utils/goalTasks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

/** Searchable list of unlinked tasks, or of note folders + notes. */
function LinkExistingPopover({ goalId, type }: { goalId: string; type: "task" | "note" }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const { data, isLoading } = useGoalLinkOptions(goalId, open);
  const link = useGoalLink();
  const items: { id: string; title: string; goalId: string | null; kind: "task" | "note" | "folder"; noteCount?: number }[] =
    type === "task"
      ? (data?.tasks ?? []).map((t) => ({ ...t, kind: "task" as const }))
      : [
        ...(data?.folders ?? []).map((f) => ({ ...f, kind: "folder" as const })),
        ...(data?.notes ?? []).map((n) => ({ ...n, kind: "note" as const })),
      ];
  const filtered = items.filter((i) => (i.title || t("goals.links.untitled")).toLowerCase().includes(q.toLowerCase().trim()));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Link2 className="size-3.5" /> {t("goals.links.linkExisting")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <div className="border-b border-border p-2">
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={type === "task" ? t("goals.links.searchTasks") : t("goals.links.searchNotes")}
            className="h-8 w-full rounded-md bg-transparent px-2 text-sm outline-none"
          />
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          {isLoading && <div className="m-2 h-6 animate-pulse rounded bg-muted" />}
          {!isLoading && filtered.length === 0 && <p className="px-2 py-6 text-center text-xs text-muted-foreground">{t("goals.links.nothing")}</p>}
          {filtered.map((i) => {
            const linking = link.isPending && link.variables?.targetId === i.id;
            return (
              <button
                key={i.id}
                type="button"
                disabled={link.isPending}
                onClick={() => link.mutate({ id: goalId, type: i.kind, targetId: i.id, attach: true })}
                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm hover:bg-accent disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent"
              >
                {i.kind === "folder" && <Folder className="size-3.5 shrink-0 text-muted-foreground" />}
                {i.kind === "note" && <StickyNote className="size-3.5 shrink-0 text-muted-foreground" />}
                <span dir="auto" className="min-w-0 flex-1 truncate">{i.title || t("goals.links.untitled")}</span>
                {i.kind === "folder" && !linking && !i.goalId && (
                  <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">{i.noteCount}</span>
                )}
                {linking ? (
                  <Spinner className="size-3.5 shrink-0 text-muted-foreground" />
                ) : (
                  i.goalId && <span className="shrink-0 text-[10px] text-muted-foreground">{t("goals.links.movesHere")}</span>
                )}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TaskRow({ task, goal, hideMilestone, onEdit, onRemind }: {
  task: GoalTask; goal: GoalDetail; hideMilestone: boolean; onEdit: () => void; onRemind: () => void;
}) {
  const { t } = useTranslation();
  const toggle = useToggleGoalTask();
  const link = useGoalLink();
  const visibility = useSetGoalTaskVisibility();
  const remove = useDeleteGoalTask();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const busy = link.isPending || visibility.isPending || remove.isPending;
  const sub = !hideMilestone && task.goalId !== goal.id ? goal.subGoals.find((s) => s.id === task.goalId) : null;
  const due = task.dueDate ? new Date(task.dueDate) : null;
  const overdue = !!due && !task.completed && isPast(due) && !isToday(due);
  const priority = task.priority !== "medium" ? TASK_PRIORITY_STYLES[task.priority] : null;

  return (
    <div className={cn("group flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-muted/40 sm:px-3", (link.isPending || remove.isPending) && "opacity-60")}>
      {toggle.isPending ? (
        <Spinner className="mt-0.5 shrink-0 text-muted-foreground" />
      ) : (
        <Checkbox
          className="mt-0.5"
          checked={task.completed}
          disabled={link.isPending || remove.isPending}
          onCheckedChange={(c) => toggle.mutate({ id: task.id, completed: !!c })}
          aria-label={task.completed ? t("goals.sub.markNotDone", { title: task.title }) : t("goals.sub.markDone", { title: task.title })}
        />
      )}
      <button type="button" onClick={onEdit} disabled={remove.isPending} className="block min-w-0 flex-1 cursor-pointer text-start">
        <p dir="auto" className={cn("truncate text-sm", task.completed && "text-muted-foreground line-through")}>{task.title}</p>
        {task.description && <p dir="auto" className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{task.description}</p>}
        {(due || sub || priority || task.showInTasks) && (
          <div className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] text-muted-foreground">
            {due && <span className={cn(overdue && "text-rose-600 dark:text-rose-400")}>{isToday(due) ? t("goals.links.today") : format(due, "MMM d")}</span>}
            {priority && <span className={priority.text}>{priority.label}</span>}
            {sub && <span className="truncate">↳ {sub.title}</span>}
            {task.showInTasks && <span className="inline-flex items-center gap-1"><ListTodo className="size-3" /> {t("goals.links.alsoInTasks")}</span>}
          </div>
        )}
      </button>
      <div className={cn(
        "flex shrink-0 items-center sm:transition-opacity",
        !busy && "sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100",
      )}>
        {!task.completed && (
          <Button variant="ghost" size="icon-sm" onClick={onRemind} aria-label={t("goals.links.remindMe")} title={t("goals.links.remindMe")} className="text-muted-foreground">
            <Bell className="size-4" />
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" disabled={busy} aria-label={t("goals.links.moreActions")} className="text-muted-foreground">
              {busy ? <Spinner /> : <MoreHorizontal className="size-4" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            <DropdownMenuItem onSelect={onEdit}><Pencil /> {t("common.edit")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => visibility.mutate({ goalId: goal.id, taskId: task.id, showInTasks: !task.showInTasks })}>
              <ListTodo /> {task.showInTasks ? t("goals.links.removeFromTasks") : t("goals.links.showInTasks")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => link.mutate({ id: task.goalId ?? goal.id, type: "task", targetId: task.id, attach: false })}>
              <Unlink /> {t("goals.links.unlink")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}><Trash2 /> {t("common.delete")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {confirmDelete && (
        <AlertDialog
          title={t("goals.links.deleteTitle")}
          description={t("goals.links.deleteBody", { title: task.title })}
          acceptButtonText={t("common.delete")}
          AcceptButtonVariant="danger"
          open={confirmDelete}
          setOpen={setConfirmDelete}
          onConfirm={() => remove.mutate(
            { goalId: goal.id, taskId: task.id },
            { onSuccess: () => toast.default(t("goals.toast.taskDeleted")) },
          )}
        />
      )}
    </div>
  );
}

function TaskGroupSection({ title, tasks, collapsed, onToggle, children }: {
  title: string; tasks: GoalTask[]; collapsed: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  const done = tasks.filter((t) => t.completed).length;
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!collapsed}
        className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-start text-xs font-medium hover:bg-muted/40 sm:px-3"
      >
        <ChevronDown className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", collapsed && "-rotate-90")} />
        <span dir="auto" className="min-w-0 truncate">{title}</span>
        <span className="ms-auto shrink-0 font-normal text-muted-foreground tabular-nums">{done}/{tasks.length}</span>
      </button>
      {!collapsed && <div className="divide-y divide-border/60">{children}</div>}
    </div>
  );
}

export function GoalTasksSection({ goal }: { goal: GoalDetail }) {
  const { t } = useTranslation();
  const createTask = useCreateGoalTask();
  const { sort, grouped, setSort, setGrouped } = useGoalTasksViewStore();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState(goal.id);
  // off by default: tasks added here live on the goal page only
  const [showInTasks, setShowInTasks] = useState(false);
  const [remindTask, setRemindTask] = useState<GoalTask | null>(null);
  const [editing, setEditing] = useState<GoalTask | null>(null);
  const [milestoneFilter, setMilestoneFilter] = useState("all");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const done = goal.tasks.filter((t) => t.completed).length;
  const hasSubs = goal.subGoals.length > 0;
  const openSubs = goal.subGoals.filter((s) => s.status !== "completed");
  const isMilestone = goal.metric === "milestone";

  // A sub-goal can be completed or deleted while it's selected: fall back instead of pointing at it.
  const addTo = openSubs.some((s) => s.id === target) ? target : goal.id;
  const filter = milestoneFilter === goal.id || goal.subGoals.some((s) => s.id === milestoneFilter) ? milestoneFilter : "all";

  const sorted = sortGoalTasks(goal.tasks, sort);
  const countOf = (id: string) => goal.tasks.filter((t) => t.goalId === id).length;
  const visible = filter === "all" ? sorted : sorted.filter((t) => t.goalId === filter);
  const groups = hasSubs && grouped && filter === "all" ? groupGoalTasks(goal, sorted) : null;

  const changeFilter = (value: string) => {
    setMilestoneFilter(value);
    // A new task should land in the view being looked at, not vanish into another one.
    if (value === goal.id || openSubs.some((s) => s.id === value)) setTarget(value);
  };

  const toggleGroup = (id: string) =>
    setCollapsed((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const value = title.trim();
    if (!value || createTask.isPending) return;
    // Clear right away; the pending row below shows the task until the list catches up.
    setTitle("");
    createTask.mutate({ goalId: addTo, title: value, showInTasks }, { onError: () => setTitle(value) });
  };

  const renderRow = (t: GoalTask) => (
    <TaskRow
      key={t.id}
      task={t}
      goal={goal}
      hideMilestone={!!groups || filter !== "all"}
      onEdit={() => setEditing(t)}
      onRemind={() => setRemindTask(t)}
    />
  );

  return (
    <SectionCard
      icon={<CircleCheckBig className="size-4 text-primary" />}
      title={t("goals.links.tasks")}
      description={goal.tasks.length ? t("goals.links.doneOf", { done, total: goal.tasks.length }) : goal.metric === "task" ? t("goals.links.fromTasks") : t("goals.links.concrete")}
      action={<LinkExistingPopover goalId={goal.id} type="task" />}
      contentClassName="pt-1"
    >
      <form onSubmit={add} className="space-y-2">
        <div className="flex items-center gap-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("goals.links.addPlaceholder")}
            maxLength={100}
            aria-label={t("goals.links.newTask")}
          />
          {/* preventDefault keeps focus in the input, so the mobile keyboard stays open between tasks */}
          <Button
            type="submit"
            size="icon"
            disabled={!title.trim() || createTask.isPending}
            onMouseDown={(e) => e.preventDefault()}
            aria-label={t("goals.links.addTask")}
            title={t("goals.links.addTask")}
            className="shrink-0"
          >
            {createTask.isPending ? <Spinner /> : <Plus className="size-4" />}
          </Button>
        </div>
        <div className="flex items-center gap-2">
          {openSubs.length > 0 && (
            <Select value={addTo} onValueChange={setTarget}>
              <SelectTrigger size="sm" className="min-w-0 flex-1 text-xs sm:max-w-64" aria-label={t("goals.links.addTo")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start" className="max-w-[calc(100vw-2rem)]">
                <SelectItem value={goal.id}>{t("goals.thisGoal")}</SelectItem>
                {openSubs.map((s) => <SelectItem key={s.id} value={s.id}>↳ {s.title}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Toggle
            size="sm"
            pressed={showInTasks}
            onPressedChange={setShowInTasks}
            aria-label={t("goals.links.alsoAdd")}
            title={showInTasks ? t("goals.links.alsoAddOn") : t("goals.links.alsoAddOff")}
            className={cn(
              "h-8 shrink-0 cursor-pointer gap-1 px-2 text-xs text-muted-foreground",
              showInTasks && "data-[state=on]:bg-primary/10 data-[state=on]:text-primary",
            )}
          >
            <ListTodo className="size-3.5" />
            {showInTasks ? t("goals.links.inTasks") : t("goals.links.goalOnly")}
          </Toggle>
        </div>
      </form>

      {(goal.tasks.length > 1 || filter !== "all") && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
          {hasSubs && (
            <Select value={filter} onValueChange={changeFilter}>
              <SelectTrigger size="sm" className="min-w-0 basis-full text-xs sm:max-w-64 sm:flex-1 sm:basis-auto" aria-label={isMilestone ? t("goals.links.filterByMilestone") : t("goals.links.filterBySubGoal")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start" className="max-w-[calc(100vw-2rem)]">
                <SelectItem value="all">{t("goals.links.allTasks", { count: goal.tasks.length })}</SelectItem>
                <SelectItem value={goal.id}>{t("goals.links.thisGoalCount", { count: countOf(goal.id) })}</SelectItem>
                {goal.subGoals.map((s) => <SelectItem key={s.id} value={s.id}>↳ {s.title} ({countOf(s.id)})</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          {hasSubs && filter === "all" && (
            <Toggle
              size="sm"
              pressed={grouped}
              onPressedChange={setGrouped}
              aria-label={isMilestone ? t("goals.links.groupByMilestone") : t("goals.links.groupBySubGoal")}
              title={grouped ? t("goals.links.flatList") : isMilestone ? t("goals.links.groupByMilestone") : t("goals.links.groupBySubGoal")}
              className={cn(
                "h-8 shrink-0 cursor-pointer gap-1 px-2 text-xs text-muted-foreground",
                grouped && "data-[state=on]:bg-primary/10 data-[state=on]:text-primary",
              )}
            >
              <Layers className="size-3.5" /> {t("goals.links.group")}
            </Toggle>
          )}
          <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
            <SelectTrigger size="sm" className="ms-auto w-auto shrink-0 gap-1.5 text-xs" aria-label={t("goals.links.sortTasks")}>
              <ArrowUpDown className="size-3.5" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              {GOAL_TASK_SORTS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="mt-2">
        {createTask.isPending && (
          <div className="flex items-center gap-3 px-2 py-2 sm:px-3" aria-live="polite">
            <Spinner className="shrink-0 text-muted-foreground" />
            <p className="truncate text-sm text-muted-foreground">{createTask.variables.title}</p>
          </div>
        )}
        {groups ? (
          <div className="space-y-1">
            {groups.map((g) => (
              <TaskGroupSection
                key={g.id}
                title={g.title}
                tasks={g.tasks}
                collapsed={collapsed.includes(g.id)}
                onToggle={() => toggleGroup(g.id)}
              >
                {g.tasks.map(renderRow)}
              </TaskGroupSection>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-border/60">{visible.map(renderRow)}</div>
        )}
        {filter !== "all" && visible.length === 0 && (
          <p className="px-2 py-6 text-center text-xs text-muted-foreground">{t("goals.links.noTasks")}</p>
        )}
      </div>

      <GoalTaskDialog goalId={goal.id} task={editing} open={!!editing} onOpenChange={(o) => !o && setEditing(null)} />
      <ReminderFormDialog
        open={!!remindTask}
        onOpenChange={(o) => !o && setRemindTask(null)}
        lockLink
        defaults={remindTask ? {
          title: remindTask.title,
          link: { type: "task", id: remindTask.id, title: remindTask.title },
          ...(remindTask.dueDate && parseISO(remindTask.dueDate) > new Date() && {
            at: new Date(new Date(remindTask.dueDate).setHours(9, 0, 0, 0)),
          }),
        } : undefined}
      />
    </SectionCard>
  );
}

function GoalNoteRow({ note, onDetach, detaching }: { note: GoalNote; onDetach?: () => void; detaching?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={cn("group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/40 sm:px-3", detaching && "opacity-60")}>
      <StickyNote className="size-4 shrink-0 text-muted-foreground" />
      <Link to={`/note/${note.id}`} dir="auto" className="min-w-0 flex-1 truncate text-sm hover:underline">{note.title || t("goals.links.untitled")}</Link>
      <span className="shrink-0 text-[11px] text-muted-foreground">{format(new Date(note.updatedAt), "MMM d")}</span>
      {onDetach && (
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={detaching}
          onClick={onDetach}
          aria-label={t("goals.links.detachNote")}
          title={t("goals.links.detachNoteHint")}
          className={cn("text-muted-foreground", !detaching && "sm:opacity-0 sm:group-hover:opacity-100")}
        >
          {detaching ? <Spinner /> : <Unlink className="size-4" />}
        </Button>
      )}
    </div>
  );
}

export function GoalNotesSection({ goal }: { goal: GoalDetail }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const link = useGoalLink();
  const [openFolders, setOpenFolders] = useState<string[]>([]);
  const folderIds = new Set(goal.noteFolders.map((f) => f.id));
  // notes inside a linked folder are listed under that folder
  const looseNotes = goal.notes.filter((n) => !n.folderId || !folderIds.has(n.folderId));
  const isEmpty = goal.noteFolders.length === 0 && looseNotes.length === 0;
  const busy = (id: string) => link.isPending && link.variables?.targetId === id;

  const toggleFolder = (id: string) =>
    setOpenFolders((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  return (
    <SectionCard
      icon={<StickyNote className="size-4 text-primary" />}
      title={t("goals.links.notes")}
      action={
        <div className="flex items-center">
          <LinkExistingPopover goalId={goal.id} type="note" />
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => navigate(`/note/new?goal=${goal.id}`)}>
            <Plus className="size-3.5" /> {t("goals.links.new")}
          </Button>
        </div>
      }
      contentClassName="pt-1"
    >
      {isEmpty ? (
        <EmptyState compact icon={StickyNote} title={t("goals.links.noNotes")} description={t("goals.links.noNotesHint")} className="py-5" />
      ) : (
        <div className="space-y-1">
          {goal.noteFolders.map((f) => {
            const open = openFolders.includes(f.id);
            return (
              <div key={f.id} className={cn("rounded-lg", busy(f.id) && "opacity-60")}>
                <div className="group flex items-center gap-1 rounded-lg hover:bg-muted/40">
                  <button
                    type="button"
                    onClick={() => toggleFolder(f.id)}
                    aria-expanded={open}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-2 py-2 text-start sm:px-3"
                  >
                    <ChevronDown className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
                    <Folder className="size-4 shrink-0 text-muted-foreground" />
                    <span dir="auto" className="min-w-0 truncate text-sm font-medium">{f.name}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                      {t("goals.links.noteCount", { count: f.notes.length })}
                    </span>
                  </button>
                  <Button variant="ghost" size="icon-sm" asChild className="text-muted-foreground sm:opacity-0 sm:group-hover:opacity-100">
                    <Link to={`/notes?folder=${f.id}`} aria-label={t("goals.links.openFolder")} title={t("goals.links.openFolder")}>
                      <ArrowUpRight className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={busy(f.id)}
                    onClick={() => link.mutate({ id: goal.id, type: "folder", targetId: f.id, attach: false })}
                    aria-label={t("goals.links.detachFolder")}
                    title={t("goals.links.detachFolderHint")}
                    className={cn("text-muted-foreground", !busy(f.id) && "sm:opacity-0 sm:group-hover:opacity-100")}
                  >
                    {busy(f.id) ? <Spinner /> : <Unlink className="size-4" />}
                  </Button>
                </div>
                {open && (
                  <div className="ms-5 border-s border-border/60 ps-1">
                    {f.notes.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-muted-foreground">{t("goals.links.emptyFolder")}</p>
                    ) : (
                      f.notes.map((n) => <GoalNoteRow key={n.id} note={n} />)
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {looseNotes.length > 0 && (
            <div className="divide-y divide-border/60">
              {looseNotes.map((n) => (
                <GoalNoteRow
                  key={n.id}
                  note={n}
                  detaching={busy(n.id)}
                  onDetach={() => link.mutate({ id: goal.id, type: "note", targetId: n.id, attach: false })}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </SectionCard>
  );
}
