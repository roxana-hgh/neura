import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { EDITABLE, fieldLabel, inputTypeOf } from "@/features/assistant/lib/operationFields";
import type { FieldValue, Operation } from "@/features/assistant/types/agent";

const LONG = ["description", "content"];
const REQUIRED = ["title", "name", "content", "date"];

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** "11:30" moved by some minutes, around midnight if need be */
const shiftTime = (time: string, by: number) => {
  const total = (minutesOf(time) + by + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

interface OperationEditorProps {
  operation: Operation;
  saving: boolean;
  onSave: (args: Record<string, FieldValue>) => void;
  onCancel: () => void;
}

/** Changes a draft before it is approved. Only what was edited is sent; the server checks it again. */
export function OperationEditor({ operation: op, saving, onSave, onCancel }: OperationEditorProps) {
  const { t } = useTranslation();
  const fields = EDITABLE[op.tool] ?? [];
  const [initial] = useState(() =>
    Object.fromEntries(fields.map((key) => [key, String(op.args[key] ?? op.before?.[key] ?? "")])),
  );
  const [values, setValues] = useState(initial);
  const changed = fields.filter((key) => values[key] !== initial[key]);
  const valid = fields.every((key) => !REQUIRED.includes(key) || values[key].trim());

  const submit = () => {
    if (!changed.length) return onCancel();
    onSave(Object.fromEntries(changed.map((key) => {
      const value = values[key].trim();
      // an update clears a field with "", a new item simply goes without it
      if (!value) return [key, op.action === "update" ? "" : null];
      return [key, inputTypeOf(key) === "number" ? Number(value) : value];
    })));
  };

  return (
    <form
      className="grid grid-cols-2 gap-3 px-4 py-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !saving) submit();
      }}
    >
      {fields.map((key, i) => {
        const id = `${op.id}-${key}`;
        const type = inputTypeOf(key);
        const set = (value: string) =>
          setValues((v) => ({
            ...v,
            [key]: value,
            // a new start keeps the length
            ...(key === "time" && value && v.time && v.endTime && { endTime: shiftTime(v.endTime, minutesOf(value) - minutesOf(v.time)) }),
          }));
        return (
          <div key={key} className={cn("min-w-0 space-y-1.5", type === "text" && key !== "priority" && "col-span-2")}>
            <Label htmlFor={id} className="text-xs text-muted-foreground">{fieldLabel(key)}</Label>
            {key === "priority" ? (
              <Select value={values[key] || undefined} onValueChange={set}>
                <SelectTrigger id={id} className="w-full"><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {(["high", "medium", "low"] as const).map((p) => (
                    <SelectItem key={p} value={p}>{t(`tasks.priority.${p}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : LONG.includes(key) ? (
              <Textarea id={id} dir="auto" rows={key === "content" ? 5 : 2} value={values[key]} onChange={(e) => set(e.target.value)} />
            ) : (
              <Input
                id={id}
                type={type}
                dir={type === "text" ? "auto" : undefined}
                min={type === "number" ? 1 : undefined}
                autoFocus={i === 0}
                value={values[key]}
                onChange={(e) => set(e.target.value)}
                className="dark:scheme-dark"
              />
            )}
          </div>
        );
      })}
      <div className="col-span-2 flex justify-end gap-1.5 pt-1">
        <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button type="submit" size="sm" disabled={!valid || saving}>
          {saving && <Spinner />} {t("common.save")}
        </Button>
      </div>
    </form>
  );
}
