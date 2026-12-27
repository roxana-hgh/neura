import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { format, parseISO } from "date-fns";
import { Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDueTime } from "@/lib/time";
import { ItemLink } from "@/features/assistant/components/ItemLink";
import { ITEM_KINDS } from "@/features/assistant/lib/itemKinds";
import type { ItemKind, Source } from "@/features/assistant/types/agent";

interface ContextPanelProps {
  /** What the answer is based on; undefined = there is no answer yet */
  sources?: Source[];
  /** Everything this conversation has used, to name what was left out */
  known: Source[];
  excludedIds: string[];
  onExcludedChange?: (ids: string[]) => void;
  disabled?: boolean;
}

/** The one detail worth a second line. */
function useDetail() {
  const { t } = useTranslation();
  return ({ kind, meta }: Source) => {
    if (!meta) return undefined;
    if (meta.done) return t("assistant.context.done");
    if (meta.progress !== undefined) return `${meta.progress}%`;
    const parts = [
      meta.date && format(parseISO(meta.date), "EEE, MMM d"),
      meta.time && formatDueTime(meta.time),
      kind === "task" && meta.priority === "high" && t("tasks.priority.high"),
      meta.text,
    ].filter(Boolean);
    return parts.join(" · ") || undefined;
  };
}

function SourceRow({ source, action, muted }: { source: Source; action?: ReactNode; muted?: boolean }) {
  const detail = useDetail()(source);
  const { icon: Icon } = ITEM_KINDS[source.kind];
  return (
    <li className="group/row flex items-start gap-1">
      <ItemLink
        kind={source.kind}
        id={source.id}
        title={source.title}
        className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-start transition-colors outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/35"
      >
        <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1">
          <span className={cn("line-clamp-2 text-[13px]", muted && "text-muted-foreground")}><span dir="auto">{source.title}</span></span>
          {detail && <span className="line-clamp-1 text-xs text-muted-foreground"><span dir="auto">{detail}</span></span>}
        </span>
      </ItemLink>
      {action}
    </li>
  );
}

const KIND_ORDER = Object.keys(ITEM_KINDS) as ItemKind[];

/** What the shown answer is based on. Only real sources: nothing used means nothing listed. */
export function ContextPanel({ sources, known, excludedIds, onExcludedChange, disabled }: ContextPanelProps) {
  const { t } = useTranslation();
  const active = (sources ?? []).filter((s) => !excludedIds.includes(s.id));
  const excluded = excludedIds.map((id) => known.find((s) => s.id === id)).filter((s) => !!s);

  const groups = (cited: boolean) =>
    KIND_ORDER.map((kind) => ({ kind, items: active.filter((s) => s.kind === kind && s.cited === cited) })).filter((g) => g.items.length);

  const section = (title: string, cited: boolean) => {
    const list = groups(cited);
    if (!list.length) return null;
    return (
      <section className="space-y-3">
        <h3 className={cn("px-2 text-xs font-medium", cited ? "text-signal" : "text-muted-foreground")}>{title}</h3>
        {list.map(({ kind, items }) => (
          <div key={kind}>
            <h4 className="px-2 pb-0.5 text-xs text-muted-foreground">{ITEM_KINDS[kind].label}</h4>
            <ul>
              {items.map((s) => (
                <SourceRow
                  key={s.id}
                  source={s}
                  muted={!cited}
                  action={onExcludedChange && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled}
                      aria-label={t("assistant.context.remove", { title: s.title })}
                      title={t("assistant.context.remove", { title: s.title })}
                      onClick={() => onExcludedChange([...excludedIds, s.id])}
                      className="mt-0.5 shrink-0 text-muted-foreground transition-opacity md:opacity-0 md:group-focus-within/row:opacity-100 md:group-hover/row:opacity-100"
                    >
                      <X />
                    </Button>
                  )}
                />
              ))}
            </ul>
          </div>
        ))}
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {section(t("assistant.context.used"), true)}
      {section(t("assistant.context.checked"), false)}
      {!active.length && (
        <div className="px-2 text-[13px]">
          {sources
            ? <p className="text-muted-foreground">{t("assistant.context.none")}</p>
            : (
              <>
                <p className="font-medium">{t("assistant.context.empty")}</p>
                <p className="mt-1 text-pretty text-muted-foreground">{t("assistant.context.emptyBody")}</p>
              </>
            )}
        </div>
      )}
      {excluded.length > 0 && (
        <section>
          <h3 className="px-2 pb-1 text-xs font-medium text-muted-foreground">{t("assistant.context.excluded")}</h3>
          <ul>
            {excluded.map((s) => (
              <SourceRow
                key={s.id}
                source={{ ...s, meta: undefined }}
                muted
                action={onExcludedChange && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={disabled}
                    aria-label={t("assistant.context.restoreItem", { title: s.title })}
                    title={t("assistant.context.restore")}
                    onClick={() => onExcludedChange(excludedIds.filter((id) => id !== s.id))}
                    className="shrink-0 text-muted-foreground"
                  >
                    <Undo2 />
                  </Button>
                )}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
