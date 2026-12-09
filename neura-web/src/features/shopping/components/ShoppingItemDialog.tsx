import { useEffect, useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import ResponsiveModal, { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateShoppingItem } from "@/features/shopping/hooks/useShopping";
import {
  ShoppingItemSchema,
  type ShoppingItemFormInput,
  type ShoppingItemFormValues,
} from "@/features/shopping/schemas/shopping.schema";
import type { ShoppingItem } from "@/features/shopping/types/shopping";

interface ShoppingItemDialogProps {
  item: ShoppingItem | null;
  onOpenChange: (open: boolean) => void;
  /** Categories already used in the list, offered as suggestions */
  categories: string[];
  onDelete: (item: ShoppingItem) => void;
}

const toText = (v: number | string | null | undefined) => (v == null ? "" : String(v));

export function ShoppingItemDialog({ item, onOpenChange, categories, onDelete }: ShoppingItemDialogProps) {
  const { t } = useTranslation();
  const categoriesId = useId();
  const update = useUpdateShoppingItem(item?.listId ?? "");

  const form = useForm<ShoppingItemFormInput, unknown, ShoppingItemFormValues>({
    resolver: zodResolver(ShoppingItemSchema),
    defaultValues: { name: "", quantity: "", unit: "", category: "", price: "", note: "" },
  });

  useEffect(() => {
    if (item) {
      form.reset({
        name: item.name,
        quantity: toText(item.quantity),
        unit: item.unit ?? "",
        category: item.category ?? "",
        price: toText(item.price),
        note: item.note ?? "",
      });
    }
  }, [item, form]);

  const submit = (values: ShoppingItemFormValues) => {
    if (!item) return;
    // the cache updates at once (optimistic), so the dialog can close right away
    update.mutate({ id: item.id, ...values });
    onOpenChange(false);
  };

  const { errors } = form.formState;
  const error = (message?: string) =>
    message && <p className="mt-1.5 text-xs font-medium text-destructive">{message}</p>;

  return (
    <ResponsiveModal open={!!item} onOpenChange={onOpenChange} title={t("shopping.itemForm.title")}>
      <form onSubmit={form.handleSubmit(submit)} className="flex min-h-0 flex-1 flex-col">
        <ModalBody className="space-y-4">
          <div>
            <Label htmlFor="shopping-item-name" className="mb-2">{t("shopping.itemForm.name")}</Label>
            <Input id="shopping-item-name" dir="auto" maxLength={120} {...form.register("name")} />
            {error(errors.name?.message)}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="shopping-item-qty" className="mb-2">{t("shopping.itemForm.quantity")}</Label>
              <Input id="shopping-item-qty" inputMode="decimal" placeholder="2" {...form.register("quantity")} />
              {error(errors.quantity?.message)}
            </div>
            <div>
              <Label htmlFor="shopping-item-unit" className="mb-2">{t("shopping.itemForm.unit")}</Label>
              <Input
                id="shopping-item-unit"
                dir="auto"
                maxLength={20}
                placeholder={t("shopping.itemForm.unitPlaceholder")}
                {...form.register("unit")}
              />
              {error(errors.unit?.message)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="shopping-item-category" className="mb-2">{t("shopping.itemForm.category")}</Label>
              <Input
                id="shopping-item-category"
                dir="auto"
                maxLength={40}
                list={categoriesId}
                placeholder={t("shopping.itemForm.categoryPlaceholder")}
                {...form.register("category")}
              />
              <datalist id={categoriesId}>
                {categories.map((c) => <option key={c} value={c} />)}
              </datalist>
              {error(errors.category?.message)}
            </div>
            <div>
              <Label htmlFor="shopping-item-price" className="mb-2">{t("shopping.itemForm.price")}</Label>
              <Input
                id="shopping-item-price"
                inputMode="decimal"
                placeholder={t("shopping.itemForm.pricePlaceholder")}
                {...form.register("price")}
              />
              {error(errors.price?.message)}
            </div>
          </div>

          <div>
            <Label htmlFor="shopping-item-note" className="mb-2">{t("shopping.itemForm.note")}</Label>
            <Textarea
              id="shopping-item-note"
              dir="auto"
              rows={2}
              maxLength={500}
              className="resize-none"
              placeholder={t("shopping.itemForm.notePlaceholder")}
              {...form.register("note")}
            />
            {error(errors.note?.message)}
          </div>
        </ModalBody>
        <ModalActions
          submitLabel={t("common.save")}
          onCancel={() => onOpenChange(false)}
          leading={
            item && (
              <Button
                type="button"
                variant="destructive-soft"
                onClick={() => {
                  onOpenChange(false);
                  onDelete(item);
                }}
              >
                <Trash2 /> {t("common.delete")}
              </Button>
            )
          }
        />
      </form>
    </ResponsiveModal>
  );
}
