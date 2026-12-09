import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import ResponsiveModal, { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateShoppingList, useUpdateShoppingList } from "@/features/shopping/hooks/useShopping";
import { SHOPPING_COLOR_OPTIONS, SHOPPING_COLORS } from "@/features/shopping/lib/shoppingColors";
import { ShoppingListSchema, type ShoppingListFormValues } from "@/features/shopping/schemas/shopping.schema";
import type { ShoppingListSummary } from "@/features/shopping/types/shopping";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface ShoppingListFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this list; create a new one when undefined */
  list?: Pick<ShoppingListSummary, "id" | "name" | "color"> | null;
  onCreated?: (list: ShoppingListSummary) => void;
}

export function ShoppingListFormDialog({ open, onOpenChange, list, onCreated }: ShoppingListFormDialogProps) {
  const { t } = useTranslation();
  const create = useCreateShoppingList();
  const update = useUpdateShoppingList();
  const busy = create.isPending || update.isPending;

  const form = useForm<ShoppingListFormValues>({
    resolver: zodResolver(ShoppingListSchema),
    defaultValues: { name: "", color: "green" },
  });

  useEffect(() => {
    if (open) form.reset({ name: list?.name ?? "", color: list?.color ?? "green" });
  }, [open, list, form]);

  const submit = (values: ShoppingListFormValues) => {
    if (list) {
      update.mutate({ id: list.id, ...values }, {
        onSuccess: () => {
          toast.success(t("shopping.toast.listUpdated"));
          onOpenChange(false);
        },
      });
    } else {
      create.mutate(values, {
        onSuccess: (created) => {
          toast.success(t("shopping.toast.listCreated"));
          onOpenChange(false);
          onCreated?.(created);
        },
      });
    }
  };

  const nameError = form.formState.errors.name?.message;

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={list ? t("shopping.listForm.editTitle") : t("shopping.listForm.newTitle")}
    >
      <form onSubmit={form.handleSubmit(submit)} className="flex min-h-0 flex-1 flex-col">
        <ModalBody className="space-y-5">
          <div>
            <Label htmlFor="shopping-list-name" className="mb-2">{t("shopping.listForm.name")}</Label>
            <Input
              id="shopping-list-name"
              autoFocus
              dir="auto"
              maxLength={60}
              placeholder={t("shopping.listForm.namePlaceholder")}
              aria-invalid={!!nameError}
              {...form.register("name")}
            />
            {nameError && <p className="mt-1.5 text-xs font-medium text-destructive">{nameError}</p>}
          </div>

          <div>
            <Label className="mb-2">{t("shopping.listForm.color")}</Label>
            <Controller
              control={form.control}
              name="color"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {SHOPPING_COLOR_OPTIONS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      title={SHOPPING_COLORS[value].label}
                      aria-label={SHOPPING_COLORS[value].label}
                      aria-pressed={field.value === value}
                      onClick={() => field.onChange(value)}
                      className={cn(
                        "flex size-7 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-110",
                        SHOPPING_COLORS[value].swatch,
                        field.value === value && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
                      )}
                    >
                      {field.value === value && <Check className="size-3.5 text-white drop-shadow" />}
                    </button>
                  ))}
                </div>
              )}
            />
          </div>
        </ModalBody>
        <ModalActions
          submitLabel={list ? t("common.save") : t("shopping.listForm.create")}
          busy={busy}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </ResponsiveModal>
  );
}
