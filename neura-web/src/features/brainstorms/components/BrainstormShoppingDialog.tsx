import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lightbulb, ShoppingBasket } from "lucide-react";
import { useTranslation } from "react-i18next";
import ResponsiveModal, { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useProcessBrainstorm } from "@/features/brainstorms/hooks/useBrainstorms";
import type { Brainstorm } from "@/features/brainstorms/types/brainstorm";
import { useAddItemsToList, useCreateShoppingList, useShoppingLists } from "@/features/shopping/hooks/useShopping";
import { formatQuantity, parseItemsInput } from "@/features/shopping/lib/shoppingText";
import type { ShoppingListSummary } from "@/features/shopping/types/shopping";
import { toast } from "@/lib/toast";

const NEW_LIST = "__new";

interface BrainstormShoppingDialogProps {
  item: Brainstorm | null;
  onClose: () => void;
  onConverted?: () => void;
}

/** A list that sounds like groceries wins; otherwise the first one */
function defaultListId(lists: ShoppingListSummary[]) {
  const groceries = lists.find((l) => /grocer|food|خوار|سوپر|مواد غذایی/i.test(l.name));
  return (groceries ?? lists[0])?.id ?? NEW_LIST;
}

/**
 * Brainstorm → shopping items. The text is split into items (one per line or comma,
 * "2 kg rice" reads a quantity), and lands on a list picked here, or a new one.
 */
export function BrainstormShoppingDialog({ item, onClose, onConverted }: BrainstormShoppingDialogProps) {
  const { t } = useTranslation();
  return (
    <ResponsiveModal
      open={!!item}
      onOpenChange={(open) => !open && onClose()}
      title={<span className="text-lg font-semibold leading-none">{t("brainstorms.convert.shoppingTitle")}</span>}
      preventOutsideClose
    >
      {/* keyed: every item starts from its own text */}
      {item && <ShoppingForm key={item.id} item={item} onClose={onClose} onConverted={onConverted} />}
    </ResponsiveModal>
  );
}

function ShoppingForm({ item, onClose, onConverted }: { item: Brainstorm; onClose: () => void; onConverted?: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: lists, isLoading } = useShoppingLists();
  const createList = useCreateShoppingList();
  const addItems = useAddItemsToList();
  const process = useProcessBrainstorm();

  const [pickedListId, setListId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [text, setText] = useState(item.content);

  // until the user picks, follow the lists as they load
  const listId = pickedListId ?? (lists ? defaultListId(lists) : NEW_LIST);
  const isNew = listId === NEW_LIST;
  const items = useMemo(() => parseItemsInput(text), [text]);
  const busy = createList.isPending || addItems.isPending;
  const canSave = items.length > 0 && (!isNew || !!newName.trim()) && !isLoading;

  const save = async () => {
    if (!canSave) return;
    // creating the list toasts its own error
    let list: { id: string; name: string };
    try {
      list = isNew
        ? await createList.mutateAsync({ name: newName.trim(), color: "green" })
        : lists!.find((l) => l.id === listId)!;
    } catch {
      return;
    }
    try {
      await addItems.mutateAsync({ listId: list.id, items });
      process.mutate({ id: item.id, shoppingListId: list.id });
      toast.success(t("brainstorms.toast.movedToShopping", { count: items.length, list: list.name }), {
        action: { label: t("brainstorms.toast.open"), onClick: () => navigate(`/shopping/${list.id}`) },
      });
      onConverted?.();
      onClose();
    } catch {
      toast.error(t("brainstorms.toast.shoppingFailed"));
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <ModalBody className="space-y-4">
        <div>
          <Label className="mb-2">{t("brainstorms.convert.shoppingList")}</Label>
          <Select value={listId} onValueChange={setListId} disabled={isLoading}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={t("common.loading")} />
            </SelectTrigger>
            <SelectContent position="popper" className="max-h-72">
              {lists?.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  <ShoppingBasket /> {l.name}
                </SelectItem>
              ))}
              <SelectItem value={NEW_LIST}>+ {t("brainstorms.convert.newShoppingList")}</SelectItem>
            </SelectContent>
          </Select>
          {isNew && (
            <Input
              autoFocus
              dir="auto"
              maxLength={60}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={t("shopping.listForm.namePlaceholder")}
              aria-label={t("shopping.listForm.name")}
              className="mt-2"
            />
          )}
        </div>

        <div>
          <Label htmlFor="brainstorm-shopping-items" className="mb-2">{t("brainstorms.convert.shoppingItems")}</Label>
          <Textarea
            id="brainstorm-shopping-items"
            dir="auto"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="resize-none"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">{t("brainstorms.convert.shoppingHint")}</p>
        </div>

        {items.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {items.map((i, at) => {
              const qty = formatQuantity({ quantity: i.quantity ?? null, unit: i.unit ?? null });
              return (
                <span
                  key={at}
                  dir="auto"
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs"
                >
                  <span className="truncate">{i.name}</span>
                  {qty && <span className="shrink-0 text-muted-foreground tabular-nums">{qty}</span>}
                </span>
              );
            })}
          </div>
        ) : (
          <div className="flex gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2">
            <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <p className="text-xs text-muted-foreground">{t("brainstorms.convert.shoppingEmpty")}</p>
          </div>
        )}
      </ModalBody>
      <ModalActions
        submitLabel={t("brainstorms.convert.addToShopping", { count: items.length })}
        busy={busy}
        disabled={!canSave}
        onCancel={onClose}
      />
    </form>
  );
}
