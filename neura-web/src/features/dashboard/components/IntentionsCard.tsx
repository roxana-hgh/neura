import { useState } from "react";
import { Compass, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { CHIP, CHIP_ROW, CHIP_ROW_LABEL } from "@/features/dashboard/utils/styles";
import ChipRow from "@/features/dashboard/components/ChipRow";
import {
  useCreateIntention,
  useDeleteIntention,
  useIntentions,
  useUpdateIntention,
} from "@/features/dashboard/hooks/useIntentions";
import { MAX_INTENTION_TITLE, MAX_INTENTIONS, type Intention } from "@/features/dashboard/types/intention";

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

function IntentionChip({
  intention,
  editing,
  onEditingChange: setEditing,
}: {
  intention: Intention;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
}) {
  const { t } = useTranslation();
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
        className="ms-1 flex size-6 shrink-0 lg:size-5 items-center justify-center rounded-full text-muted-foreground outline-none transition-[background-color,color,opacity] focus-visible:ring-[3px] focus-visible:ring-ring/40 hover:bg-primary/10 hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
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
  const [editingId, setEditingId] = useState<Intention["id"] | null>(null);

  const canAdd = intentions.length < MAX_INTENTIONS;

  return (
    <section
      aria-label={t("dashboard.intentions.title")}
      className={cn(CHIP_ROW, className)}
    >
      <h2 className={CHIP_ROW_LABEL} title={t("dashboard.intentions.description")}>
        <Compass className="size-3.5" />
        {t("dashboard.intentions.title")}
      </h2>

      {isPending ? (
        <div className="flex flex-wrap gap-2">
          {[24, 32, 20].map((w) => (
            <div key={w} className="h-8 lg:h-7 animate-pulse rounded-full bg-muted motion-reduce:animate-none" style={{ width: `${w * 4}px` }} />
          ))}
        </div>
      ) : (
        <div className="min-w-0 flex-1">
          <ChipRow
            // the field must never sit on a hidden line, nor a chip that is still saving
            forceOpen={adding || editingId !== null || create.isPending}
            trailing={
              canAdd && !adding && (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  aria-label={t("dashboard.intentions.add")}
                  title={t("dashboard.intentions.add")}
                  className={cn(
                    CHIP,
                    "shrink-0 gap-1 border-dashed border-border text-muted-foreground outline-none transition-[border-color,color] hover:border-foreground/30 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40",
                    intentions.length ? "w-8 justify-center lg:w-7" : "px-3",
                  )}
                >
                  <Plus className="size-3.5" />
                  {!intentions.length && t("dashboard.intentions.add")}
                </button>
              )
            }
          >
            {intentions.map((intention) => (
              <IntentionChip
                key={intention.id}
                intention={intention}
                editing={editingId === intention.id}
                onEditingChange={(editing) => setEditingId(editing ? intention.id : null)}
              />
            ))}

            {create.isPending && (
              <span key="saving" className={cn(CHIP, "border-primary/20 bg-primary/5 px-3 opacity-60")} dir="auto">
                {create.variables}
              </span>
            )}

            {adding && canAdd && (
              <ChipInput
                key="add"
                placeholder={t("dashboard.intentions.placeholder")}
                keepOpen
                onClose={() => setAdding(false)}
                onSave={(title) => create.mutate(title)}
              />
            )}
          </ChipRow>

          {intentions.length === 0 && !adding && !create.isPending && (
            <p className="mt-1.5 text-xs text-muted-foreground">{t("dashboard.intentions.emptyHint")}</p>
          )}
        </div>
      )}
    </section>
  );
}

export default IntentionsCard;
