import { useDeferredValue, useState } from "react";
import { useTranslation } from "react-i18next";
import { differenceInCalendarDays, format, isToday } from "date-fns";
import { Search, SquarePen, Trash2 } from "lucide-react";
import AlertDialog from "@/components/shared/AlertDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/lib/utils";
import { formatClock } from "@/features/events/lib/eventTime";
import { useConversationList, useDeleteConversation } from "@/features/assistant/hooks/useConversations";
import type { ConversationSummary } from "@/features/assistant/types/agent";

interface HistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeId: string | null;
  onSelect: (id: string | null) => void;
}

const GROUPS = ["today", "yesterday", "week", "older"] as const;
const groupOf = (c: ConversationSummary) => {
  const days = differenceInCalendarDays(new Date(), new Date(c.updatedAt));
  return days <= 0 ? "today" : days === 1 ? "yesterday" : days < 7 ? "week" : "older";
};

/** Earlier conversations: open, search, delete, or start a new one. */
export function HistorySheet({ open, onOpenChange, activeId, onSelect }: HistorySheetProps) {
  const { t } = useTranslation();
  const { isRtl } = useLanguage();
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const { data, isPending, isError, refetch } = useConversationList(search, open);
  const remove = useDeleteConversation();
  // kept while the dialog fades out
  const [deleting, setDeleting] = useState<ConversationSummary | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const pick = (id: string | null) => {
    onSelect(id);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={isRtl ? "right" : "left"} className="w-[88%] gap-0 sm:max-w-sm">
        <SheetHeader className="gap-3 pb-3">
          <SheetTitle className="pe-8">{t("assistant.history.title")}</SheetTitle>
          <SheetDescription className="sr-only">{t("assistant.history.search")}</SheetDescription>
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              dir={query ? "auto" : undefined}
              value={query}
              maxLength={100}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t("assistant.history.search")}
              placeholder={t("assistant.history.search")}
              className="ps-9"
            />
          </div>
          <Button type="button" variant="outline" onClick={() => pick(null)}>
            <SquarePen /> {t("assistant.page.newChat")}
          </Button>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {isPending ? (
            <div className="space-y-2 px-2 pt-2">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-11 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />)}
            </div>
          ) : isError ? (
            <div className="space-y-2 px-2 pt-4 text-sm">
              <p className="text-muted-foreground">{t("assistant.history.loadFailed")}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>{t("assistant.tryAgain")}</Button>
            </div>
          ) : !data.length ? (
            <p className="px-2 pt-4 text-sm text-muted-foreground">{t(search ? "assistant.history.noMatch" : "assistant.history.empty")}</p>
          ) : (
            GROUPS.map((group) => {
              const items = data.filter((c) => groupOf(c) === group);
              if (!items.length) return null;
              return (
                <section key={group} className="pt-3">
                  <h3 className="px-2 pb-1 text-xs font-medium text-muted-foreground">{t(`assistant.history.${group}`)}</h3>
                  <ul>
                    {items.map((c) => {
                      const date = new Date(c.updatedAt);
                      return (
                        <li key={c.id} className="group/row relative">
                          <button
                            type="button"
                            aria-current={c.id === activeId || undefined}
                            onClick={() => pick(c.id)}
                            className={cn(
                              "w-full cursor-pointer rounded-lg py-2 ps-2 pe-11 text-start transition-colors outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/35",
                              c.id === activeId && "bg-accent",
                            )}
                          >
                            <span className="flex items-baseline gap-2">
                              <span dir="auto" className="min-w-0 flex-1 truncate text-sm font-medium">{c.title}</span>
                              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{isToday(date) ? formatClock(date) : format(date, "MMM d")}</span>
                            </span>
                            {c.preview && <span dir="auto" className="block truncate text-xs text-muted-foreground">{c.preview}</span>}
                          </button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`${t("assistant.history.delete")}: ${c.title}`}
                            title={t("assistant.history.delete")}
                            onClick={() => {
                              setDeleting(c);
                              setConfirmOpen(true);
                            }}
                            className="absolute end-1 top-1/2 -translate-y-1/2 text-muted-foreground active:scale-100 md:opacity-0 md:group-focus-within/row:opacity-100 md:group-hover/row:opacity-100"
                          >
                            <Trash2 />
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })
          )}
        </div>

        <AlertDialog
          open={confirmOpen}
          setOpen={setConfirmOpen}
          title={t("assistant.history.deleteTitle")}
          description={t("assistant.history.deleteBody", { title: deleting?.title ?? "" })}
          acceptButtonText={t("common.delete")}
          AcceptButtonVariant="danger"
          onConfirm={() => deleting && remove.mutate(deleting.id)}
        />
      </SheetContent>
    </Sheet>
  );
}
