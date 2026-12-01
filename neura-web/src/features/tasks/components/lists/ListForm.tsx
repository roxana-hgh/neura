import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { colors } from "@/types/color";
import { ListSchema, type ListFormInput, type ListFormValues } from "@/features/tasks/schemas/list.schema";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";


// All available colors with their Tailwind bg class written out explicitly
// (Tailwind needs full class strings present at build time — no dynamic interpolation)
const COLOR_OPTIONS: { value: colors; bgClass: string; label: string }[] = [
  { value: "blue",   bgClass: "bg-blue-400",   get label() { return i18n.t("common.colors.blue"); } },
  { value: "green",  bgClass: "bg-green-400",  get label() { return i18n.t("common.colors.green"); } },
  { value: "red",    bgClass: "bg-red-400",    get label() { return i18n.t("common.colors.red"); } },
  { value: "yellow", bgClass: "bg-yellow-400", get label() { return i18n.t("common.colors.yellow"); } },
  { value: "orange", bgClass: "bg-orange-400", get label() { return i18n.t("common.colors.orange"); } },
  { value: "pink",   bgClass: "bg-pink-400",   get label() { return i18n.t("common.colors.pink"); } },
  { value: "purple", bgClass: "bg-purple-400", get label() { return i18n.t("common.colors.purple"); } },
  { value: "gray",   bgClass: "bg-gray-400",   get label() { return i18n.t("common.colors.gray"); } },
];

interface IProps {
  initialValues?: Partial<ListFormValues>;
  onSubmit: (data: ListFormValues) => void;
  submitLabel: string;
}

function ListForm({ initialValues, onSubmit, submitLabel }: IProps) {
  const { t } = useTranslation();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ListFormInput, unknown, ListFormValues>({
    resolver: zodResolver(ListSchema),
    defaultValues: {
      name: initialValues?.name ?? "",
      color: initialValues?.color ?? "blue",
      description: initialValues?.description ?? "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

      {/* ── Name ── */}
      <div>
        <Label className="mb-2">{t("tasks.lists.name")}</Label>
        <Input {...register("name")} placeholder={t("tasks.lists.namePlaceholder")} />
        {errors.name && (
          <p className="mt-1.5 text-xs font-medium text-destructive">{errors.name.message}</p>
        )}
      </div>

      {/* ── Color picker ── */}
      <div>
        <Label className="mb-3">{t("tasks.lists.color")}</Label>
        <Controller
          name="color"
          control={control}
          render={({ field }) => (
            <div className="flex flex-wrap gap-2 mt-2">
              {COLOR_OPTIONS.map(({ value, bgClass, label }) => {
                const isSelected = field.value === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={label}
                    title={label}
                    onClick={() => field.onChange(value)}
                    className={`
                      w-7 h-7 rounded-full transition-all duration-150 cursor-pointer
                      ${bgClass}
                      ${isSelected
                        ? "ring-2 ring-offset-2 ring-offset-background ring-foreground scale-110"
                        : "opacity-70 hover:opacity-100 hover:scale-105"
                      }
                    `}
                  />
                );
              })}
            </div>
          )}
        />
        {errors.color && (
          <p className="mt-1.5 text-xs font-medium text-destructive">{errors.color.message}</p>
        )}
      </div>

      {/* ── Description ── */}
      <div>
        <Label className="mb-2">{t("tasks.lists.descriptionOptional")}</Label>
        <Textarea {...register("description")} placeholder={t("tasks.lists.descriptionPlaceholder")} className="resize-none" rows={3} />
        {errors.description && (
          <p className="mt-1.5 text-xs font-medium text-destructive">{errors.description.message}</p>
        )}
      </div>

      {/* ListForm always sits in a Dialog (AddNewList / EditList) */}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {t("common.cancel")}
          </Button>
        </DialogClose>
        <Button type="submit" className="min-w-24" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default ListForm;