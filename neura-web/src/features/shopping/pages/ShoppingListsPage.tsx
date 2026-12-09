import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleCheckBig, ListChecks, Plus, ShoppingBasket, ShoppingCart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import AlertDialog from "@/components/shared/AlertDialog";
import EmptyState from "@/components/shared/EmptyState";
import PageHeader from "@/components/shared/PageHeader";
import StatTile from "@/components/shared/StatTile";
import { ShoppingListCard } from "@/features/shopping/components/ShoppingListCard";
import { ShoppingListFormDialog } from "@/features/shopping/components/ShoppingListFormDialog";
import { useDeleteShoppingList, useShoppingLists } from "@/features/shopping/hooks/useShopping";
import { formatPrice } from "@/features/shopping/lib/shoppingText";
import type { ShoppingListSummary } from "@/features/shopping/types/shopping";
import { toast } from "@/lib/toast";

function CardsSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-xl border border-border bg-card" />
      ))}
    </div>
  );
}

export function ShoppingListsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: lists, isLoading } = useShoppingLists();
  const remove = useDeleteShoppingList();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ShoppingListSummary | null>(null);
  const [toDelete, setToDelete] = useState<ShoppingListSummary | null>(null);

  const all = lists ?? [];
  const toBuy = all.reduce((n, l) => n + l.itemCount - l.checkedCount, 0);
  const bought = all.reduce((n, l) => n + l.checkedCount, 0);
  const estimate = all.reduce((n, l) => n + l.remainingTotal, 0);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("shopping.page.eyebrow")}
        title={t("shopping.page.title")}
        description={t("shopping.page.description")}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus /> {t("shopping.page.newList")}
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon={<ListChecks className="size-3.5" />} label={t("shopping.stats.lists")} value={all.length} isLoading={isLoading} />
        <StatTile icon={<ShoppingCart className="size-3.5" />} label={t("shopping.stats.toBuy")} value={toBuy} isLoading={isLoading} />
        <StatTile icon={<CircleCheckBig className="size-3.5" />} label={t("shopping.stats.bought")} value={bought} isLoading={isLoading} />
        <StatTile
          icon={<ShoppingBasket className="size-3.5" />}
          label={t("shopping.stats.estimate")}
          value={estimate ? formatPrice(estimate) : "—"}
          hint={t("shopping.stats.estimateHint")}
          isLoading={isLoading}
        />
      </div>

      {isLoading ? (
        <CardsSkeleton />
      ) : all.length === 0 ? (
        <EmptyState
          icon={ShoppingBasket}
          title={t("shopping.empty.title")}
          description={t("shopping.empty.description")}
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus /> {t("shopping.page.newList")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {all.map((list) => (
            <ShoppingListCard
              key={list.id}
              list={list}
              onEdit={(l) => {
                setEditing(l);
                setFormOpen(true);
              }}
              onDelete={setToDelete}
            />
          ))}
        </div>
      )}

      <ShoppingListFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        list={editing}
        onCreated={(created) => navigate(`/shopping/${created.id}`)}
      />

      <AlertDialog
        open={!!toDelete}
        setOpen={(open) => !open && setToDelete(null)}
        title={t("shopping.deleteList.title", { name: toDelete?.name ?? "" })}
        description={t("shopping.deleteList.description", { count: toDelete?.itemCount ?? 0 })}
        acceptButtonText={t("common.delete")}
        AcceptButtonVariant="danger"
        onConfirm={() =>
          toDelete && remove.mutate(toDelete.id, { onSuccess: () => toast.success(t("shopping.toast.listDeleted")) })
        }
      />
    </div>
  );
}
