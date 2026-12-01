import type { FocusSessionTag } from "@/features/focus/types/focusSession";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TAG_LABELS } from "@/features/focus/utils/time";
import { useTranslation } from "react-i18next";


const TAGS: FocusSessionTag[] = ["work", "personal", "study", "break", "other"];

interface Props {
  name: string;
  onNameChange: (v: string) => void;
  description: string;
  onDescriptionChange: (v: string) => void;
  tag: FocusSessionTag | undefined;
  onTagChange: (v: FocusSessionTag | undefined) => void;
}

function SessionFormFields({ name, onNameChange, description, onDescriptionChange, tag, onTagChange }: Props) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <label htmlFor="session-name" className="text-sm font-medium text-stone-700 dark:text-neutral-200">
  {t("focus.session.name")}
</label>
        <Input id="session-name" value={name} onChange={(e) => onNameChange(e.target.value)} placeholder={t("focus.session.namePlaceholder")} />
      </div>

      <div className="grid gap-2">
        <label htmlFor="session-tag" className="text-sm font-medium">{t("focus.session.category")}</label>
        <Select value={tag ?? "none"} onValueChange={(v) => onTagChange(v === "none" ? undefined : (v as FocusSessionTag))}>
          <SelectTrigger id="session-tag"><SelectValue placeholder={t("focus.session.selectCategory")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">{t("focus.session.none")}</SelectItem>
            {TAGS.map((t) => <SelectItem key={t} value={t}>{TAG_LABELS[t]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <label htmlFor="session-description" className="text-sm font-medium">{t("focus.session.descriptionOptional")}</label>
        <Textarea id="session-description" value={description} onChange={(e) => onDescriptionChange(e.target.value)} placeholder={t("focus.session.descriptionPlaceholder")} rows={3} />
      </div>
    </div>
  );
}

export default SessionFormFields;