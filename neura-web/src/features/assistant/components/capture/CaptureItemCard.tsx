import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { AlertCircle, CalendarDays, Check, ChevronDown, Clock, MapPin, Plus, Tag, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CAPTURE_KINDS,
  KIND_FIELDS,
  KIND_STYLES,
  shoppingItemLabel,
  switchKind,
} from "@/features/assistant/lib/captureKinds";
import type { CaptureItem } from "@/features/assistant/types/capture";

interface CaptureItemCardProps {
  item: CaptureItem;
  onChange: (item: CaptureItem) => void;
  onRemove: () => void;
  error?: string;
  disabled?: boolean;
}

const chipClass =
  "inline-flex h-7 items-center gap-1.5 rounded-full border border-input bg-card px-2.5 text-xs text-foreground shadow-xs transition-colors hover:border-foreground/20 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25 dark:bg-input/20";
const addChipClass =
  "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-dashed border-border px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground";
const bareInput = "min-w-0 bg-transparent outline-none placeholder:text-muted-foreground";

/** A chip holding a field, with an × that clears it. */
function FieldChip({ icon, children, onClear, clearLabel }: { icon: ReactNode; children: ReactNode; onClear?: () => void; clearLabel: string }) {
  return (
    <span className={chipClass}>
      <span className="text-muted-foreground [&_svg]:size-3.5">{icon}</span>
      {children}
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label={clearLabel}
          className="-me-1 rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="size-3" />
        </button>
      )}
    </span>
  );
}

/** One captured item, editable in place: kind, title and the fields that kind uses. */
export function CaptureItemCard({ item, onChange, onRemove, error, disabled }: CaptureItemCardProps) {
  const { t } = useTranslation();
  const [newProduct, setNewProduct] = useState("");
  const kind = KIND_STYLES[item.kind];
  const fields = KIND_FIELDS[item.kind];
  const KindIcon = kind.icon;

  const set = (patch: Partial<CaptureItem>) => onChange({ ...item, ...patch });
  const clear = (...keys: (keyof CaptureItem)[]) => {
    const next = { ...item };
    keys.forEach((k) => delete next[k]);
    onChange(next);
  };

  const addProduct = () => {
    const name = newProduct.trim();
    if (!name) return;
    set({ items: [...(item.items ?? []), { name }] });
    setNewProduct("");
  };

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-2.5 transition-colors animate-in fade-in slide-in-from-bottom-1 duration-200",
        error && "border-destructive/40",
      )}
    >
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={disabled}
            aria-label={t("assistant.capture.changeKind")}
            className={cn(
              "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full ps-2 pe-1.5 text-xs font-medium outline-none transition-[filter] hover:brightness-95 focus-visible:ring-[3px] focus-visible:ring-ring/40 dark:hover:brightness-125",
              kind.tile,
            )}
          >
            <KindIcon className="size-3.5" />
            {kind.label}
            <ChevronDown className="size-3 opacity-60" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-40">
            {CAPTURE_KINDS.map((k) => {
              const s = KIND_STYLES[k];
              const Icon = s.icon;
              return (
                <DropdownMenuItem key={k} onSelect={() => onChange(switchKind(item, k))}>
                  <span className={cn("flex size-6 items-center justify-center rounded-md", s.tile)}>
                    <Icon className="size-3.5" />
                  </span>
                  {s.label}
                  {k === item.kind && <Check className="ms-auto size-3.5" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        <input
          dir="auto"
          value={item.title}
          disabled={disabled}
          maxLength={200}
          aria-label={t("assistant.capture.title")}
          placeholder={t("assistant.capture.title")}
          onChange={(e) => set({ title: e.target.value })}
          className={cn(bareInput, "h-7 flex-1 text-sm font-medium")}
        />

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          disabled={disabled}
          aria-label={t("assistant.capture.remove")}
          onClick={onRemove}
          className="shrink-0 text-muted-foreground"
        >
          <X />
        </Button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {fields.when &&
          (item.date || item.kind !== "task" ? (
            <FieldChip
              icon={<CalendarDays />}
              clearLabel={t("assistant.capture.clear")}
              onClear={item.kind === "task" ? () => clear("date", "time") : undefined}
            >
              <input
                type="date"
                value={item.date ?? format(new Date(), "yyyy-MM-dd")}
                disabled={disabled}
                aria-label={t("assistant.capture.date")}
                onChange={(e) => (e.target.value ? set({ date: e.target.value }) : clear("date", "time"))}
                className={cn(bareInput, "w-30 tabular-nums")}
              />
            </FieldChip>
          ) : (
            <button type="button" disabled={disabled} className={addChipClass} onClick={() => set({ date: format(new Date(), "yyyy-MM-dd") })}>
              <Plus className="size-3" /> {t("assistant.capture.date")}
            </button>
          ))}

        {fields.when &&
          (item.date || item.kind !== "task") &&
          (item.time ? (
            <FieldChip icon={<Clock />} clearLabel={t("assistant.capture.clear")} onClear={() => clear("time")}>
              <input
                type="time"
                value={item.time}
                disabled={disabled}
                aria-label={t("assistant.capture.time")}
                onChange={(e) => (e.target.value ? set({ time: e.target.value }) : clear("time"))}
                className={cn(bareInput, "w-22 tabular-nums")}
              />
            </FieldChip>
          ) : (
            <>
              {item.kind === "event" && <span className="px-1 text-xs text-muted-foreground">{t("assistant.capture.allDay")}</span>}
              <button type="button" disabled={disabled} className={addChipClass} onClick={() => set({ time: "09:00" })}>
                <Plus className="size-3" /> {t("assistant.capture.time")}
              </button>
            </>
          ))}

        {fields.location &&
          (item.location !== undefined ? (
            <FieldChip icon={<MapPin />} clearLabel={t("assistant.capture.clear")} onClear={() => clear("location")}>
              <input
                dir="auto"
                value={item.location}
                disabled={disabled}
                maxLength={200}
                autoFocus={!item.location}
                placeholder={t("assistant.capture.location")}
                aria-label={t("assistant.capture.location")}
                onChange={(e) => set({ location: e.target.value })}
                className={cn(bareInput, "w-28")}
              />
            </FieldChip>
          ) : (
            <button type="button" disabled={disabled} className={addChipClass} onClick={() => set({ location: "" })}>
              <Plus className="size-3" /> {t("assistant.capture.location")}
            </button>
          ))}

        {fields.tag && item.tag && (
          <FieldChip icon={<Tag />} clearLabel={t("assistant.capture.clear")} onClear={() => clear("tag")}>
            <span dir="auto" className="max-w-32 truncate">{item.tag}</span>
          </FieldChip>
        )}

        {item.kind === "shopping" && (
          <>
            <FieldChip icon={<KindIcon />} clearLabel={t("assistant.capture.clear")}>
              <input
                dir="auto"
                value={item.list ?? ""}
                disabled={disabled}
                maxLength={60}
                placeholder={t("assistant.capture.defaultList")}
                aria-label={t("assistant.capture.list")}
                onChange={(e) => set({ list: e.target.value })}
                className={cn(bareInput, "w-24")}
              />
            </FieldChip>
            {(item.items ?? []).map((product, i) => (
              <span key={`${product.name}-${i}`} className="inline-flex h-7 items-center gap-1 rounded-full bg-muted ps-2.5 pe-1 text-xs">
                <span dir="auto" className="max-w-40 truncate">{shoppingItemLabel(product)}</span>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={t("assistant.capture.remove")}
                  onClick={() => set({ items: item.items?.filter((_, j) => j !== i) })}
                  className="rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <input
              dir="auto"
              value={newProduct}
              disabled={disabled}
              maxLength={120}
              placeholder={t("assistant.capture.addProduct")}
              aria-label={t("assistant.capture.addProduct")}
              onChange={(e) => setNewProduct(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  addProduct();
                }
              }}
              onBlur={addProduct}
              className={cn(bareInput, "h-7 w-24 rounded-full border border-dashed border-border px-2.5 text-xs focus:border-ring")}
            />
          </>
        )}
      </div>

      {fields.details && (
        <textarea
          dir="auto"
          rows={1}
          value={item.details ?? ""}
          disabled={disabled}
          maxLength={2000}
          placeholder={t("assistant.capture.details")}
          aria-label={t("assistant.capture.details")}
          onChange={(e) => set({ details: e.target.value })}
          className={cn(bareInput, "mt-2 field-sizing-content max-h-32 w-full resize-none text-[13px] leading-relaxed text-muted-foreground")}
        />
      )}

      {error && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-destructive">
          <AlertCircle className="size-3.5 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}
