import { MoreHorizontal, Pencil, StickyNote, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatPrice, formatQuantity } from "@/features/shopping/lib/shoppingText";
import type { ShoppingItem } from "@/features/shopping/types/shopping";
import { cn } from "@/lib/utils";

interface ShoppingItemRowProps {
  item: ShoppingItem;
  onToggle: (item: ShoppingItem) => void;
  onEdit: (item: ShoppingItem) => void;
  onDelete: (item: ShoppingItem) => void;
  /** Show the category under the name (when the list isn't grouped by it) */
  showCategory?: boolean;
}

/** One line on the list: a big tap target to cross it off, the name opens the details. */
export function ShoppingItemRow({ item, onToggle, onEdit, onDelete, showCategory }: ShoppingItemRowProps) {
  const { t } = useTranslation();
  const quantity = formatQuantity(item);

  return (
    <div className="group flex items-center gap-1 rounded-lg pe-1 transition-colors hover:bg-muted/40">
      {/* the whole start of the row toggles: easy to hit with a thumb in a store */}
      <label className="flex cursor-pointer items-center self-stretch ps-2.5 pe-2 sm:ps-3">
        <Checkbox
          checked={item.checked}
          onCheckedChange={() => onToggle(item)}
          aria-label={item.checked ? t("shopping.item.uncheck", { name: item.name }) : t("shopping.item.check", { name: item.name })}
          className="size-5 rounded-full sm:size-5 [&_svg]:size-3.5 sm:[&_svg]:size-3.5"
        />
      </label>

      <button
        type="button"
        onClick={() => onEdit(item)}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 text-start"
      >
        <div className="min-w-0 flex-1">
          <p
            dir="auto"
            className={cn(
              "truncate text-sm transition-colors",
              item.checked && "text-muted-foreground line-through decoration-muted-foreground/60",
            )}
          >
            {item.name}
          </p>
          {(item.note || (showCategory && item.category)) && (
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
              {showCategory && item.category && (
                <span dir="auto" className="shrink-0 rounded-full bg-muted px-1.5 py-px">{item.category}</span>
              )}
              {item.note && (
                <span dir="auto" className="inline-flex min-w-0 items-center gap-1">
                  <StickyNote className="size-3 shrink-0" />
                  <span className="truncate">{item.note}</span>
                </span>
              )}
            </p>
          )}
        </div>

        {quantity && (
          <span
            className={cn(
              "shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums",
              item.checked ? "text-muted-foreground/70" : "text-foreground/80",
            )}
          >
            {quantity}
          </span>
        )}
        {item.price != null && (
          <span className={cn("shrink-0 text-xs tabular-nums", item.checked ? "text-muted-foreground/70" : "text-muted-foreground")}>
            {formatPrice(item.price)}
          </span>
        )}
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("common.moreOptions")}
            className="shrink-0 text-muted-foreground sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 data-[state=open]:opacity-100"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuItem onSelect={() => onEdit(item)}><Pencil /> {t("common.edit")}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => onDelete(item)}><Trash2 /> {t("common.delete")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
