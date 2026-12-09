import { useState } from "react";
import { Compass, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
  useCreateIntention,
  useDeleteIntention,
  useIntentions,
  useUpdateIntention,
} from "@/features/dashboard/hooks/useIntentions";
import { MAX_INTENTION_TITLE, MAX_INTENTIONS, type Intention } from "@/features/dashboard/types/intention";

const CHIP = "inline-flex h-8 items-center rounded-full border text-sm";

/** Pill-shaped text field: Enter / blur saves, Esc cancels. `keepOpen`: Enter clears it for the next one. */
function ChipInput({
  initial = "",
  placeholder,
  keepOpen = false,
  onSave,
  onClose,
}: {
  initial?: string;
  placeholder?: string;
  keepOpen?: boolean;
  onSave: (title: string) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState(initial);
  const commit = (stayOpen: boolean) => {
    const title = value.trim();
    if (title && title !== initial) onSave(title);
    if (stayOpen && title) setValue("");
    else onClose();
  };

  return (
    <input
      autoFocus
      dir="auto"
      value={value}
      maxLength={MAX_INTENTION_TITLE}
      placeholder={placeholder}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => commit(false)}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit(keepOpen);
        if (e.key === "Escape") onClose();
      }}
      style={{ width: `${Math.max(value.length, placeholder?.length ?? 12, 12) + 3}ch` }}
      className={cn(
        CHIP,
        "max-w-full border-input bg-card px-3 shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 dark:bg-input/20",
      )}
    />
  );
}

function IntentionChip({ intention }: { intention: Intention }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const update = useUpdateIntention();
  const remove = useDeleteIntention();

  if (editing) {
    return (
      <ChipInput
        initial={intention.title}
        onClose={() => setEditing(false)}
        onSave={(title) => update.mutate({ id: intention.id, title })}
      />
    );
  }

  return (
    <span
      className={cn(
        CHIP,
        "group max-w-full border-primary/20 bg-primary/5 ps-3 pe-1 transition-colors hover:border-primary/40",
        remove.isPending && "opacity-50",
      )}
    >
      <button
        type="button"
        dir="auto"
        onClick={() => setEditing(true)}
        title={t("dashboard.intentions.edit")}
        className="min-w-0 truncate rounded-full text-start outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        {update.isPending ? update.variables.title : intention.title}
      </button>
      <button
        type="button"
        aria-label={t("dashboard.intentions.remove", { title: intention.title })}
        disabled={remove.isPending}
        onClick={() => remove.mutate(intention.id)}
        className="ms-1 flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-[background-color,color,opacity] focus-visible:ring-[3px] focus-visible:ring-ring/40 hover:bg-primary/10 hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <X className="size-3.5" />
      </button>
    </span>
  );
}

/** "These days": a few things the user is focusing on lately, as editable chips. */
function IntentionsCard({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { data: intentions = [], isPending } = useIntentions();
  const create = useCreateIntention();
  const [adding, setAdding] = useState(false);

  const canAdd = intentions.length < MAX_INTENTIONS;

  return (
    <section
      aria-label={t("dashboard.intentions.title")}
      className={cn("flex flex-col gap-2 px-1 sm:flex-row sm:items-start sm:gap-4", className)}
    >
      <h2 className="flex shrink-0 items-center gap-1.5 pt-1.5 text-sm font-medium" title={t("dashboard.intentions.description")}>
        <Compass className="size-4 text-muted-foreground" />
        {t("dashboard.intentions.title")}
      </h2>

      {isPending ? (
        <div className="flex flex-wrap gap-2">
          {[24, 32, 20].map((w) => (
            <div key={w} className="h-8 animate-pulse rounded-full bg-muted motion-reduce:animate-none" style={{ width: `${w * 4}px` }} />
          ))}
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {intentions.map((intention) => (
            <IntentionChip key={intention.id} intention={intention} />
          ))}

          {create.isPending && (
            <span className={cn(CHIP, "border-primary/20 bg-primary/5 px-3 opacity-60")} dir="auto">
              {create.variables}
            </span>
          )}

          {adding && canAdd ? (
            <ChipInput
              placeholder={t("dashboard.intentions.placeholder")}
              keepOpen
              onClose={() => setAdding(false)}
              onSave={(title) => create.mutate(title)}
            />
          ) : (
            canAdd && (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className={cn(
                  CHIP,
                  "gap-1 border-dashed border-border px-3 text-muted-foreground outline-none transition-[border-color,color] hover:border-foreground/30 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40",
                )}
              >
                <Plus className="size-3.5" />
                {t("dashboard.intentions.add")}
              </button>
            )
          )}

          {intentions.length === 0 && !adding && !create.isPending && (
            <p className="min-w-0 basis-full text-xs text-muted-foreground sm:basis-auto sm:flex-1">{t("dashboard.intentions.emptyHint")}</p>
          )}
        </div>
      )}
    </section>
  );
}

export default IntentionsCard;
