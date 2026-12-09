import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MessageSquare, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { CaptureItemCard } from "@/features/assistant/components/capture/CaptureItemCard";
import { ActionBadge } from "@/features/assistant/components/ActionBadge";
import { captureErrorMessage, useCommitCapture } from "@/features/assistant/hooks/useCapture";
import type { ToolAction } from "@/features/assistant/hooks/useAssistant";
import type { CaptureItem } from "@/features/assistant/types/capture";

interface CaptureReviewProps {
  items: CaptureItem[];
  onItemsChange: (items: CaptureItem[]) => void;
  /** Items saved by this round; `allDone` = nothing left to fix */
  onSaved: (actions: ToolAction[], allDone: boolean) => void;
  onCancel: () => void;
  /** Send the original text to the chat instead */
  onAsk?: () => void;
  /** Items already saved by an earlier round (shown as badges) */
  saved?: ToolAction[];
  className?: string;
}

/**
 * The "did I get this right?" step of quick capture: the AI's guess as editable cards.
 * Saving makes no AI call; an item that fails stays here with its error, the rest are saved.
 */
export function CaptureReview({ items, onItemsChange, onSaved, onCancel, onAsk, saved = [], className }: CaptureReviewProps) {
  const { t } = useTranslation();
  const commit = useCommitCapture();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const busy = commit.isPending;

  const update = (key: string, next: CaptureItem) => onItemsChange(items.map((i) => (i.key === key ? next : i)));
  const remove = (key: string) => onItemsChange(items.filter((i) => i.key !== key));
  const addItem = () => onItemsChange([...items, { key: crypto.randomUUID(), kind: "task", title: "" }]);

  const ready = items.filter((i) => i.title.trim());

  const save = () => {
    if (!ready.length || busy) return;
    commit.mutate(ready, {
      onSuccess: (actions) => {
        const failed: Record<string, string> = {};
        const ok: ToolAction[] = [];
        actions.forEach((action, i) => {
          if (action.result?.error) failed[ready[i].key] = action.result.error;
          else ok.push(action);
        });
        setErrors(failed);
        const left = ready.filter((i) => failed[i.key]);
        onItemsChange(left);
        onSaved(ok, left.length === 0);
      },
      onError: (error) => toast.error(captureErrorMessage(error)),
    });
  };

  return (
    <div className={cn("flex flex-col", className)}>
      {saved.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-2.5">
          {saved.map((action, i) => (
            <ActionBadge key={i} action={action} />
          ))}
        </div>
      )}

      <div className="space-y-2">
        {items.map((item) => (
          <CaptureItemCard
            key={item.key}
            item={item}
            error={errors[item.key]}
            disabled={busy}
            onChange={(next) => update(item.key, next)}
            onRemove={() => remove(item.key)}
          />
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Button type="button" variant="ghost" size="sm" disabled={busy || items.length >= 10} onClick={addItem} className="text-muted-foreground">
          <Plus /> {t("assistant.capture.addItem")}
        </Button>
        {onAsk && (
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onAsk} className="text-muted-foreground">
            <MessageSquare /> {t("assistant.capture.askInstead")}
          </Button>
        )}
        <div className="ms-auto flex gap-1.5">
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onCancel}>
            {t("common.cancel")}
          </Button>
          <Button type="button" size="sm" disabled={!ready.length || busy} onClick={save}>
            {busy && <Spinner />}
            {ready.length > 1 ? t("assistant.capture.saveCount", { count: ready.length }) : t("common.save")}
          </Button>
        </div>
      </div>
    </div>
  );
}
