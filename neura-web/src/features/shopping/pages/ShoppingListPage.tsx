import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, ChevronDown, Eraser, Layers, MoreHorizontal, PartyPopper, Pencil, RotateCcw, ShoppingBasket, Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import AlertDialog from "@/components/shared/AlertDialog";
import EmptyState from "@/components/shared/EmptyState";
import { ShoppingItemDialog } from "@/features/shopping/components/ShoppingItemDialog";
import { ShoppingItemRow } from "@/features/shopping/components/ShoppingItemRow";
import { ShoppingListFormDialog } from "@/features/shopping/components/ShoppingListFormDialog";
import { ShoppingQuickAdd } from "@/features/shopping/components/ShoppingQuickAdd";
import {
  useAddShoppingItems,
  useClearCheckedItems,
  useDeleteShoppingItem,
  useDeleteShoppingList,
  useShoppingList,
  useUncheckAllItems,
  useUpdateShoppingItem,
} from "@/features/shopping/hooks/useShopping";
import { getShoppingColor } from "@/features/shopping/lib/shoppingColors";
import { formatPrice, groupByCategory, knownCategories } from "@/features/shopping/lib/shoppingText";
import { useShoppingViewStore } from "@/features/shopping/stores/shoppingViewStore";
import type { ShoppingItem } from "@/features/shopping/types/shopping";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

function ItemsSkeleton() {
  return (
    <div className="space-y-1 rounded-xl border border-border bg-card p-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 px-2 py-3">
          <div className="size-5 rounded-full bg-muted" />
          <div className="h-3.5 flex-1 animate-pulse rounded bg-muted" />
          <div className="h-3.5 w-10 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export function ShoppingListPage() {
  const { t } = useTranslation();
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const quickAddRef = useRef<HTMLInputElement>(null);
  const { data: list, isLoading, isError } = useShoppingList(id);

  const add = useAddShoppingItems(id);
  const update = useUpdateShoppingItem(id);
  const removeItem = useDeleteShoppingItem(id);
  const clearChecked = useClearCheckedItems(id);
  const uncheckAll = useUncheckAllItems(id);
  const removeList = useDeleteShoppingList();

  const { groupByCategory: grouped, collapseChecked, setGroupByCategory, setCollapseChecked } = useShoppingViewStore();
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [confirm, setConfirm] = useState<"clear" | "delete" | null>(null);

  const items = useMemo(() => list?.items ?? [], [list?.items]);
  const open = useMemo(() => items.filter((i) => !i.checked), [items]);
  // latest crossed off first: an accidental tap is easy to find and undo
  const bought = useMemo(
    () => items.filter((i) => i.checked).sort((a, b) => (b.checkedAt ?? "").localeCompare(a.checkedAt ?? "")),
    [items],
  );
  const categories = useMemo(() => knownCategories(items), [items]);
  const groups = useMemo(
    () => (grouped && categories.length > 0 ? groupByCategory(open) : [{ category: null, items: open }]),
    [grouped, categories.length, open],
  );
  const showCategoryOnRow = !grouped || categories.length === 0;

  // "N" jumps to the add field, like the Brainstorms capture box
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      quickAddRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="space-y-2 px-1">
          <div className="h-3 w-24 animate-pulse rounded bg-muted" />
          <div className="h-7 w-48 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-14 animate-pulse rounded-xl border border-border bg-card" />
        <ItemsSkeleton />
      </div>
    );
  }

  if (isError || !list) {
    return (
      <EmptyState
        icon={ShoppingBasket}
        title={t("shopping.detail.notFound")}
        description={t("shopping.detail.notFoundHint")}
        action={<Button size="sm" variant="outline" asChild><Link to="/shopping">{t("shopping.detail.back")}</Link></Button>}
      />
    );
  }

  const color = getShoppingColor(list.color);
  const percent = list.itemCount ? Math.round((list.checkedCount / list.itemCount) * 100) : 0;
  const allDone = list.itemCount > 0 && open.length === 0;

  const toggle = (item: ShoppingItem) => update.mutate({ id: item.id, checked: !item.checked });

  const deleteItem = (item: ShoppingItem) =>
    removeItem.mutate(item.id, {
      onSuccess: () =>
        toast.default(t("shopping.toast.itemDeleted", { name: item.name }), {
          action: {
            label: t("common.undo"),
            onClick: () =>
              add.mutate([{
                name: item.name, quantity: item.quantity, unit: item.unit,
                category: item.category, price: item.price, note: item.note,
              }]),
          },
        }),
    });

  const rowProps = { onToggle: toggle, onEdit: setEditingItem, onDelete: deleteItem };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="space-y-3 px-1">
        <Link to="/shopping" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> {t("shopping.detail.allLists")}
        </Link>

        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", color.tile)}>
              <ShoppingBasket className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 dir="auto" className="truncate text-lg font-semibold tracking-tight md:text-2xl">{list.name}</h1>
              <p className="text-sm text-muted-foreground tabular-nums">
                {list.itemCount === 0
                  ? t("shopping.card.empty")
                  : t("shopping.detail.summary", { open: open.length, done: list.checkedCount })}
                {list.remainingTotal > 0 && ` · ${t("shopping.card.estimate", { amount: formatPrice(list.remainingTotal) })}`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={() => setRenameOpen(true)} className="max-sm:hidden">
              <Pencil /> {t("common.edit")}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon-sm" variant="outline" aria-label={t("common.moreOptions")}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-56">
                <DropdownMenuItem onSelect={() => setRenameOpen(true)} className="sm:hidden">
                  <Pencil /> {t("common.edit")}
                </DropdownMenuItem>
                <DropdownMenuCheckboxItem checked={grouped} onCheckedChange={(v) => setGroupByCategory(!!v)}>
                  <Layers /> {t("shopping.detail.groupByCategory")}
                </DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled={!bought.length} onSelect={() => uncheckAll.mutate()}>
                  <RotateCcw /> {t("shopping.detail.shopAgain")}
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!bought.length} onSelect={() => setConfirm("clear")}>
                  <Eraser /> {t("shopping.detail.clearBought")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setConfirm("delete")}>
                  <Trash2 /> {t("shopping.detail.deleteList")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {list.itemCount > 0 && (
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("bar-fill h-full rounded-full transition-[width] duration-500", color.bar)} style={{ width: `${percent}%` }} />
          </div>
        )}
      </div>

      <ShoppingQuickAdd ref={quickAddRef} listId={list.id} items={items} />

      {/* To buy */}
      {list.itemCount === 0 ? (
        <EmptyState
          icon={ShoppingBasket}
          title={t("shopping.detail.emptyTitle")}
          description={t("shopping.detail.emptyHint")}
        />
      ) : allDone ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/50 px-6 py-8 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <PartyPopper className="size-5" />
          </span>
          <p className="font-medium">{t("shopping.detail.allDoneTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("shopping.detail.allDoneHint")}</p>
          <div className="mt-1 flex flex-wrap justify-center gap-2">
            <Button size="sm" variant="outline" onClick={() => uncheckAll.mutate()}>
              <RotateCcw /> {t("shopping.detail.shopAgain")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirm("clear")}>
              <Eraser /> {t("shopping.detail.clearBought")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-1.5">
          {groups.map((group, gi) => (
            <section key={group.category ?? "__none"} className={cn(gi > 0 && "mt-2 border-t border-border/60 pt-2")}>
              {groups.length > 1 && (
                <h2 dir="auto" className="flex items-center justify-between px-3 pt-1.5 pb-1 text-xs font-medium text-muted-foreground">
                  <span>{group.category ?? t("shopping.detail.uncategorized")}</span>
                  <span className="tabular-nums">{group.items.length}</span>
                </h2>
              )}
              {group.items.map((item) => (
                <ShoppingItemRow key={item.id} item={item} showCategory={showCategoryOnRow} {...rowProps} />
              ))}
            </section>
          ))}
        </div>
      )}

      {/* In the cart */}
      {bought.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-1.5">
          <div className="flex items-center gap-1 px-1.5">
            <button
              type="button"
              onClick={() => setCollapseChecked(!collapseChecked)}
              aria-expanded={!collapseChecked}
              className="flex flex-1 cursor-pointer items-center gap-1.5 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <ChevronDown className={cn("size-3.5 transition-transform", collapseChecked && "-rotate-90 rtl:rotate-90")} />
              {t("shopping.detail.inCart", { count: bought.length })}
            </button>
            {!allDone && (
              <Button size="xs" variant="ghost" className="text-muted-foreground" onClick={() => setConfirm("clear")}>
                <Eraser /> {t("common.clear")}
              </Button>
            )}
          </div>
          {!collapseChecked && bought.map((item) => (
            <ShoppingItemRow key={item.id} item={item} showCategory {...rowProps} />
          ))}
        </div>
      )}

      <ShoppingItemDialog
        item={editingItem}
        onOpenChange={(o) => !o && setEditingItem(null)}
        categories={categories}
        onDelete={deleteItem}
      />

      <ShoppingListFormDialog open={renameOpen} onOpenChange={setRenameOpen} list={list} />

      <AlertDialog
        open={confirm === "clear"}
        setOpen={(o) => !o && setConfirm(null)}
        title={t("shopping.detail.clearTitle")}
        description={t("shopping.detail.clearBody", { count: bought.length })}
        acceptButtonText={t("common.clear")}
        AcceptButtonVariant="danger"
        onConfirm={() =>
          clearChecked.mutate(undefined, {
            onSuccess: (r) => toast.success(t("shopping.toast.cleared", { count: r.deleted })),
          })
        }
      />

      <AlertDialog
        open={confirm === "delete"}
        setOpen={(o) => !o && setConfirm(null)}
        title={t("shopping.deleteList.title", { name: list.name })}
        description={t("shopping.deleteList.description", { count: list.itemCount })}
        acceptButtonText={t("common.delete")}
        AcceptButtonVariant="danger"
        onConfirm={() =>
          removeList.mutate(list.id, {
            onSuccess: () => {
              toast.success(t("shopping.toast.listDeleted"));
              navigate("/shopping", { replace: true });
            },
          })
        }
      />
    </div>
  );
}
