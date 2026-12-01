import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import type { User } from "@/features/settings/types/user";
import {
  MAX_ASSISTANT_INSTRUCTIONS,
  profileFormSchema,
  type ProfileFormValues,
} from "@/features/settings/schemas/profile.schema";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";


interface ProfileFormProps {
  profile: User;
  onSubmit: (values: ProfileFormValues) => void;
  isSubmitting: boolean;
}

function ProfileForm({ profile, onSubmit, isSubmitting }: ProfileFormProps) {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: profile.name,
      age: profile.age ? String(profile.age) : "",
      job: profile.job ?? "",
      gender: (profile.gender as ProfileFormValues["gender"]) ?? undefined,
      assistantInstructions: profile.assistantInstructions ?? "",
    },
  });

  const gender = useWatch({ control, name: "gender" });
  const instructionsLength = useWatch({ control, name: "assistantInstructions" })?.length ?? 0;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="name">{t("settings.form.name")}</Label>
        <Input id="name" {...register("name")} />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>

      
        <div className="space-y-2">
          <Label htmlFor="age">{t("settings.form.age")}</Label>
          <Input id="age" type="number" min={13} max={120} placeholder={t("settings.form.agePlaceholder")} {...register("age")} />
          {errors.age && <p className="text-xs text-destructive">{errors.age.message}</p>}
        </div>

        <div className="space-y-2 w-full">
          <Label htmlFor="gender">{t("settings.form.gender")}</Label>
          <Select
            value={gender}
            onValueChange={(value) =>
              setValue("gender", value as ProfileFormValues["gender"], { shouldDirty: true })
            }
          >
            <SelectTrigger id="gender">
              <SelectValue placeholder={t("settings.form.select")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">{t("settings.form.male")}</SelectItem>
              <SelectItem value="female">{t("settings.form.female")}</SelectItem>
              <SelectItem value="non_binary">{t("settings.form.nonBinary")}</SelectItem>
              <SelectItem value="prefer_not_to_say">{t("settings.form.preferNotToSay")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
     

      <div className="space-y-2">
        <Label htmlFor="job">{t("settings.form.job")}</Label>
        <Input id="job" placeholder={t("settings.form.jobPlaceholder")} {...register("job")} />
        {errors.job && <p className="text-xs text-destructive">{errors.job.message}</p>}
      </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <Label htmlFor="assistantInstructions">{t("settings.form.instructions")}</Label>
          <span
            className={cn(
              "shrink-0 text-xs tabular-nums text-muted-foreground",
              instructionsLength > MAX_ASSISTANT_INSTRUCTIONS && "text-destructive"
            )}
          >
            {instructionsLength}/{MAX_ASSISTANT_INSTRUCTIONS}
          </span>
        </div>
        <Textarea
          id="assistantInstructions"
          dir="auto"
          rows={4}
          placeholder={t("settings.form.instructionsPlaceholder")}
          {...register("assistantInstructions")}
        />
        <p className="text-xs text-muted-foreground">
          {t("settings.form.instructionsHelp")}
        </p>
        {errors.assistantInstructions && (
          <p className="text-xs text-destructive">{errors.assistantInstructions.message}</p>
        )}
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? t("settings.form.saving") : t("settings.form.save")}
        </Button>
      </div>
    </form>
  );
}

export default ProfileForm;