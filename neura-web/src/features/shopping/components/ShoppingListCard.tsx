import { Link } from "react-router-dom";
import { Check, MoreHorizontal, Pencil, ShoppingBasket, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getShoppingColor } from "@/features/shopping/lib/shoppingColors";
import { formatPrice } from "@/features/shopping/lib/shoppingText";
import type { ShoppingListSummary } from "@/features/shopping/types/shopping";
import { cn } from "@/lib/utils";

interface ShoppingListCardProps {
  list: ShoppingListSummary;
  onEdit: (list: ShoppingListSummary) => void;
  onDelete: (list: ShoppingListSummary) => void;
}

export function ShoppingListCard({ list, onEdit, onDelete }: ShoppingListCardProps) {
  const { t } = useTranslation();
  const color = getShoppingColor(list.color);
  const open = list.itemCount - list.checkedCount;
  const allDone = list.itemCount > 0 && open === 0;
  const percent = list.itemCount ? Math.round((list.checkedCount / list.itemCount) * 100) : 0;

  return (
    <div className="group relative flex flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/20">
      {/* the whole card opens the list; the menu sits above the link */}
      <Link to={`/shopping/${list.id}`} className="absolute inset-0 rounded-xl" aria-label={list.name} />

      <div className="flex items-start gap-3">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", color.tile)}>
          <ShoppingBasket className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 dir="auto" className="truncate font-medium">{list.name}</h3>
          <p className="text-xs text-muted-foreground">
            {list.itemCount === 0
              ? t("shopping.card.empty")
              : allDone
                ? t("shopping.card.allBought")
                : t("shopping.card.toBuy", { count: open })}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t("common.moreOptions")} className="relative -me-1.5 -mt-1 text-muted-foreground">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-40">
            <DropdownMenuItem onSelect={() => onEdit(list)}><Pencil /> {t("shopping.card.rename")}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => onDelete(list)}><Trash2 /> {t("common.delete")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {list.preview.length > 0 && (
        <p dir="auto" className="mt-3 line-clamp-2 text-sm text-muted-foreground">
          {list.preview.join(t("shopping.card.separator"))}
          {open > list.preview.length && ` ${t("shopping.card.more", { count: open - list.preview.length })}`}
        </p>
      )}

      <div className="mt-auto pt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
          <span className="inline-flex items-center gap-1">
            {allDone && <Check className="size-3 text-emerald-600 dark:text-emerald-400" />}
            {t("shopping.card.progress", { done: list.checkedCount, total: list.itemCount })}
          </span>
          {list.remainingTotal > 0 && <span>{t("shopping.card.estimate", { amount: formatPrice(list.remainingTotal) })}</span>}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div className={cn("bar-fill h-full rounded-full transition-[width] duration-500", color.bar)} style={{ width: `${percent}%` }} />
        </div>
      </div>
    </div>
  );
}
