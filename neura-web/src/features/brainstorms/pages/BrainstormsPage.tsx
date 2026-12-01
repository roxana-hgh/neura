import { useEffect, useMemo, useRef, useState } from "react";
import { startOfWeek } from "date-fns";
import { Archive, CalendarRange, ChevronDown, Inbox, Lightbulb, RotateCcw, Search, Sparkles, Sun, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AlertDialog from "@/components/shared/AlertDialog";
import EmptyState from "@/components/shared/EmptyState";
import PageHeader from "@/components/shared/PageHeader";
import StatTile from "@/components/shared/StatTile";
import { useWeekStartsOn } from "@/hooks/useWeekStartsOn";
import { BrainstormCapture } from "@/features/brainstorms/components/BrainstormCapture";
import { BrainstormConvertDialogs, type ConvertTarget } from "@/features/brainstorms/components/BrainstormConvertDialogs";
import { BrainstormItem } from "@/features/brainstorms/components/BrainstormItem";
import { BrainstormReview } from "@/features/brainstorms/components/BrainstormReview";
import {
  useBrainstorms, useClearProcessed, useDeleteBrainstorm, useProcessBrainstorm, useRestoreBrainstorm,
} from "@/features/brainstorms/hooks/useBrainstorms";
import { groupByCaptureDay, isNew, matchesSearch, reviewQueue, timeAgo } from "@/features/brainstorms/lib/brainstormText";
import type { Brainstorm, ReviewMode } from "@/features/brainstorms/types/brainstorm";
import { toast } from "@/lib/toast";
import { Trans, useTranslation } from "react-i18next";

type Tab = "inbox" | "processed";

function ListSkeleton() {
  return (
    <div className="space-y-1 p-1">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3 px-2 py-3">
          <div className="mt-1.5 size-2 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-2.5 w-20 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BrainstormsPage() {
  const { t } = useTranslation();
  const weekStartsOn = useWeekStartsOn();
  const captureRef = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<Tab>("inbox");
  const [search, setSearch] = useState("");
  const [review, setReview] = useState<{ mode: ReviewMode; items: Brainstorm[] } | null>(null);
  const [convert, setConvert] = useState<ConvertTarget | null>(null);
  const [toDelete, setToDelete] = useState<Brainstorm | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const inbox = useBrainstorms("inbox");
  const processed = useBrainstorms("processed");
  const process = useProcessBrainstorm();
  const restore = useRestoreBrainstorm();
  const remove = useDeleteBrainstorm();
  const clearProcessed = useClearProcessed();

  const inboxItems = useMemo(() => inbox.data ?? [], [inbox.data]);
  const processedItems = useMemo(() => processed.data ?? [], [processed.data]);

  const stats = useMemo(() => {
    const weekStart = startOfWeek(new Date(), { weekStartsOn });
    const thisWeek = processedItems.filter((b) => b.processedAt && new Date(b.processedAt) >= weekStart);
    const lastReset = [...inboxItems, ...processedItems]
      .map((b) => b.reviewedAt)
      .filter((d): d is string => !!d)
      .sort()
      .at(-1);
    return {
      fresh: inboxItems.filter(isNew).length,
      sortedThisWeek: thisWeek.length,
      tasks: thisWeek.filter((b) => b.convertedTo === "task").length,
      reminders: thisWeek.filter((b) => b.convertedTo === "reminder").length,
      lastReset,
    };
  }, [inboxItems, processedItems, weekStartsOn]);

  // "N" jumps to the capture box from anywhere on the page
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey || review) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      captureRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [review]);

  const startReview = (mode: ReviewMode) => {
    const items = reviewQueue(inboxItems, mode);
    if (!items.length) {
      toast.default(mode === "daily" ? t("brainstorms.toast.nothingNew") : t("brainstorms.toast.inboxEmpty"));
      return;
    }
    setReview({ mode, items });
  };

  const dismiss = (item: Brainstorm) =>
    process.mutate({ id: item.id }, {
      onSuccess: () => toast.default(t("brainstorms.toast.letGo"), { action: { label: t("common.undo"), onClick: () => restore.mutate(item.id) } }),
    });

  const restoreItem = (item: Brainstorm) =>
    restore.mutate(item.id, { onSuccess: () => toast.success(t("brainstorms.toast.backInInbox")) });

  const list = tab === "inbox" ? inboxItems : processedItems;
  const filtered = list.filter((b) => matchesSearch(b, search));
  const groups = tab === "inbox" ? groupByCaptureDay(filtered, weekStartsOn) : [{ label: "", items: filtered }];
  const isLoading = tab === "inbox" ? inbox.isLoading : processed.isLoading;

  const itemProps = {
    onConvert: (item: Brainstorm, kind: ConvertTarget["kind"]) => setConvert({ item, kind }),
    onDismiss: dismiss,
    onRestore: restoreItem,
    onDelete: setToDelete,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("brainstorms.page.eyebrow")}
        title={t("brainstorms.page.title")}
        description={t("brainstorms.page.description")}
        actions={
          !review && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="gap-1 flex items-center">
                  <Sparkles className="size-3" /> <span className="text-xs">{t("brainstorms.page.startReset")}</span> <ChevronDown className="size-3 opacity-70" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuItem onSelect={() => startReview("daily")} className="items-start gap-3 py-2">
                  <Sun className="mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium">{t("brainstorms.review.daily")}</p>
                    <p className="text-xs text-muted-foreground">{t("brainstorms.page.dailyHint")}</p>
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">{stats.fresh}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => startReview("weekly")} className="items-start gap-3 py-2">
                  <CalendarRange className="mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium">{t("brainstorms.review.weekly")}</p>
                    <p className="text-xs text-muted-foreground">{t("brainstorms.page.weeklyHint")}</p>
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">{inboxItems.length}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        }
      />

      <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
        <StatTile
          isLoading={inbox.isLoading}
          icon={<Inbox className="size-3.5 text-primary" />}
          label={t("brainstorms.page.inInbox")}
          value={inboxItems.length}
          hint={inboxItems.length ? t("brainstorms.page.waiting") : t("brainstorms.page.clear")}
        />
        <StatTile
          isLoading={inbox.isLoading}
          icon={<Lightbulb className="size-3.5 text-amber-500" />}
          label={t("brainstorms.page.new")}
          value={stats.fresh}
          hint={stats.lastReset ? t("brainstorms.page.lastReset", { when: timeAgo(stats.lastReset) }) : t("brainstorms.page.noReset")}
        />
        <StatTile
          isLoading={processed.isLoading}
          icon={<Archive className="size-3.5 text-emerald-500" />}
          label={t("brainstorms.page.sortedThisWeek")}
          value={stats.sortedThisWeek}
          hint={stats.sortedThisWeek ? t("brainstorms.page.sortedHint", { tasks: stats.tasks, reminders: stats.reminders }) : undefined}
        />
      </div>

      {review ? (
        <BrainstormReview key={review.mode} mode={review.mode} items={review.items} onExit={() => setReview(null)} />
      ) : (
        <>
          <BrainstormCapture ref={captureRef} />

          {stats.fresh >= 5 && tab === "inbox" && !search && (
            <button
              type="button"
              onClick={() => startReview("daily")}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-start transition hover:bg-primary/10"
            >
              <Sparkles className="size-4 shrink-0 text-primary" />
              <span className="flex-1 text-sm">
                <Trans
                  i18nKey="brainstorms.page.piling"
                  values={{ count: stats.fresh }}
                  components={[<span className="font-medium" />, <span className="text-muted-foreground" />]}
                />
              </span>
              <span className="text-xs font-medium text-primary">{t("brainstorms.page.start")}</span>
            </button>
          )}

          <section className="rounded-xl border border-border bg-card p-2 sm:p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
              <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
                <TabsList>
                  <TabsTrigger value="inbox" className="gap-1.5 text-xs">
                    {t("brainstorms.page.inbox")}
                    {!!inboxItems.length && (
                      <span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums">{inboxItems.length}</span>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="processed" className="text-xs">{t("brainstorms.page.sorted")}</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="flex items-center gap-1.5">
                {list.length > 0 && (
                  <label className="flex h-8 items-center gap-1.5 rounded-xl border border-input bg-card px-2 shadow-xs transition-[border-color,box-shadow] hover:border-foreground/20 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25 dark:bg-input/20">
                    <Search className="size-3.5 text-muted-foreground" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t("brainstorms.page.search")}
                      aria-label={t("brainstorms.page.searchLabel")}
                      className="w-28 bg-transparent text-xs outline-none placeholder:text-muted-foreground sm:w-40"
                    />
                  </label>
                )}
                {tab === "processed" && processedItems.length > 0 && (
                  <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setConfirmClear(true)}>
                    <Trash2 className="size-3.5" /> <span className="hidden sm:inline">{t("brainstorms.page.clearHistory")}</span>
                  </Button>
                )}
              </div>
            </div>

            {isLoading ? (
              <ListSkeleton />
            ) : filtered.length === 0 ? (
              search ? (
                <EmptyState compact icon={Search} title={t("brainstorms.page.noMatches")} description={t("brainstorms.page.nothingContains", { search })} />
              ) : tab === "inbox" ? (
                <EmptyState
                  compact
                  icon={Lightbulb}
                  title={t("brainstorms.page.clearTitle")}
                  description={t("brainstorms.page.clearHint")}
                  action={
                    <Button size="sm" variant="outline" onClick={() => captureRef.current?.focus()}>
                      {t("brainstorms.page.captureThought")}
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  compact
                  icon={RotateCcw}
                  title={t("brainstorms.page.nothingSorted")}
                  description={t("brainstorms.page.nothingSortedHint")}
                />
              )
            ) : (
              <div className="space-y-3">
                {groups.map((group) => (
                  <div key={group.label || "all"}>
                    {group.label && (
                      <p className="px-3 pb-1 pt-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        {group.label} <span className="font-normal tabular-nums">· {group.items.length}</span>
                      </p>
                    )}
                    <div className="divide-y divide-border/60">
                      {group.items.map((item) => (
                        <BrainstormItem key={item.id} item={item} {...itemProps} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <BrainstormConvertDialogs target={convert} onClose={() => setConvert(null)} />

      <AlertDialog
        open={!!toDelete}
        setOpen={(open) => !open && setToDelete(null)}
        title={t("brainstorms.review.deleteTitle")}
        description={t("brainstorms.page.deleteBody")}
        acceptButtonText={t("common.delete")}
        AcceptButtonVariant="danger"
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSuccess: () => toast.success(t("brainstorms.toast.deleted")) })}
      />

      <AlertDialog
        open={confirmClear}
        setOpen={setConfirmClear}
        title={t("brainstorms.page.clearHistoryTitle")}
        description={t("brainstorms.page.clearHistoryBody")}
        acceptButtonText={t("common.clear")}
        AcceptButtonVariant="danger"
        onConfirm={() =>
          clearProcessed.mutate(undefined, {
            onSuccess: ({ deleted }) => toast.success(t("brainstorms.toast.cleared", { count: deleted })),
          })
        }
      />
    </div>
  );
}
