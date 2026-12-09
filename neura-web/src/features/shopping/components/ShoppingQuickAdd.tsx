import { forwardRef, useMemo, useState } from "react";
import { CornerDownLeft, Plus, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useAddShoppingItems, useShoppingSuggestions } from "@/features/shopping/hooks/useShopping";
import { normalizeDigits, parseItemsInput } from "@/features/shopping/lib/shoppingText";
import type { ShoppingItem, ShoppingItemInput } from "@/features/shopping/types/shopping";

interface ShoppingQuickAddProps {
  listId: string;
  /** Items already on the list: hidden from the "buy again" chips while still open */
  items: ShoppingItem[];
}

const MAX_CHIPS = 8;
const key = (name: string) => normalizeDigits(name).trim().toLocaleLowerCase();

/**
 * Type and Enter. "2 kg apples", "milk x2", "نان ۳ عدد"; commas or pasted lines add
 * several at once. Chips under the field re-add things bought before.
 */
export const ShoppingQuickAdd = forwardRef<HTMLInputElement, ShoppingQuickAddProps>(function ShoppingQuickAdd(
  { listId, items },
  ref,
) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const add = useAddShoppingItems(listId);
  const { data: suggestions } = useShoppingSuggestions();

  const remembered = useMemo(() => new Map((suggestions ?? []).map((s) => [key(s.name), s])), [suggestions]);

  const chips = useMemo(() => {
    const open = new Set(items.filter((i) => !i.checked).map((i) => key(i.name)));
    const query = key(text);
    return (suggestions ?? [])
      .filter((s) => !open.has(key(s.name)))
      .filter((s) => !query || key(s.name).includes(query))
      .slice(0, MAX_CHIPS);
  }, [suggestions, items, text]);

  const save = (inputs: ShoppingItemInput[]) => {
    if (!inputs.length) return;
    // an item bought before keeps the category it had
    const withMemory = inputs.map((input) => {
      const known = remembered.get(key(input.name));
      return known && !input.category && known.category ? { ...input, category: known.category } : input;
    });
    add.mutate(withMemory);
  };

  const submit = () => {
    const inputs = parseItemsInput(text);
    if (!inputs.length) return;
    setText("");
    save(inputs);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-3 transition-shadow focus-within:border-primary/40 focus-within:shadow-sm">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-center gap-2.5"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Plus className="size-4" />
        </span>
        <input
          ref={ref}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            if (!pasted.includes("\n")) return;
            // a pasted list: one item per line
            e.preventDefault();
            save(parseItemsInput(pasted));
          }}
          onKeyDown={(e) => e.key === "Escape" && (e.target as HTMLInputElement).blur()}
          dir="auto"
          maxLength={2000}
          enterKeyHint="done"
          autoComplete="off"
          placeholder={t("shopping.quickAdd.placeholder")}
          aria-label={t("shopping.quickAdd.label")}
          className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <Button type="submit" size="sm" disabled={!text.trim()}>
          {t("common.add")} <CornerDownLeft className="size-3.5" />
        </Button>
      </form>

      {chips.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 ps-9.5">
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <RotateCcw className="size-3" /> {text ? t("shopping.quickAdd.matching") : t("shopping.quickAdd.buyAgain")}
          </span>
          {chips.map((s) => (
            <button
              key={s.name}
              type="button"
              onClick={() => {
                setText("");
                save([{ name: s.name, unit: s.unit, category: s.category }]);
              }}
              dir="auto"
              className="inline-flex max-w-44 cursor-pointer items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <Plus className="size-3 shrink-0 text-muted-foreground" />
              <span className="truncate">{s.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
