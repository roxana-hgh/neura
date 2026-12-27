import { useTranslation } from "react-i18next";
import { AlertTriangle, ArrowRight, ArrowUpRight, Check, CheckCircle2, CircleAlert, CircleSlash, Pencil, RotateCcw, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { formatDueTime } from "@/lib/time";
import { ItemLink } from "@/features/assistant/components/ItemLink";
import { ITEM_KINDS } from "@/features/assistant/lib/itemKinds";
import { changesOf, EDITABLE, extrasOf, fieldLabel, whenText } from "@/features/assistant/lib/operationFields";
import type { Operation } from "@/features/assistant/types/agent";

interface OperationRowProps {
  operation: Operation;
  /** The day is already in the group's heading */
  hideDay?: boolean;
  /** With several changes each one gets its own approve / reject */
  itemActions: boolean;
  disabled: boolean;
  onApprove: () => void;
  onReject: () => void;
  onEdit: () => void;
  onUndo: () => void;
}

function StatusMark({ operation: { status } }: { operation: Operation }) {
  const { t } = useTranslation();
  if (status === "draft") return null;
  const label = t(`assistant.preview.opStatus.${status}`);
  const [icon, tone] = {
    approved: [<Spinner key="i" className="size-3.5" />, "text-muted-foreground"],
    executing: [<Spinner key="i" className="size-3.5" />, "text-muted-foreground"],
    completed: [<CheckCircle2 key="i" className="size-3.5" />, "text-success"],
    failed: [<CircleAlert key="i" className="size-3.5" />, "text-destructive"],
    rejected: [<CircleSlash key="i" className="size-3.5" />, "text-muted-foreground"],
    undone: [<Undo2 key="i" className="size-3.5" />, "text-muted-foreground"],
  }[status];
  return <span className={cn("inline-flex shrink-0 items-center gap-1 text-xs font-medium", tone)}>{icon} {label}</span>;
}

/** One change of a proposal: what it does, exactly, and what became of it. */
export function OperationRow({ operation: op, hideDay, itemActions, disabled, onApprove, onReject, onEdit, onUndo }: OperationRowProps) {
  const { t } = useTranslation();
  const Icon = ITEM_KINDS[op.kind].icon;
  const open = op.status === "draft" || op.status === "failed";
  const off = op.status === "rejected" || op.status === "undone";
  const saved = op.result?.created ?? op.result?.updated;
  const title = op.action === "create" ? op.title : (op.before?.title as string | undefined) ?? op.title;
  const when = op.action === "create" ? whenText(op, !hideDay) : undefined;
  const text = op.action === "create" ? [op.args.description, op.args.title ? op.args.content : undefined].find((v) => typeof v === "string") as string | undefined : undefined;
  const extras = op.action === "create" ? extrasOf(op) : [];

  return (
    <div className="flex flex-wrap gap-x-3 px-4 py-3 sm:flex-nowrap">
      <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground", op.action === "delete" && !off && "text-destructive")} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p dir="auto" className={cn("min-w-0 text-sm font-medium wrap-break-word", off && "text-muted-foreground line-through")}>{title}</p>
          {op.action !== "create" && <span className={cn("text-xs text-muted-foreground", op.action === "delete" && "text-destructive")}>{t(`assistant.preview.action.${op.action}`)}</span>}
          <StatusMark operation={op} />
        </div>

        {(when || extras.length > 0) && (
          <p className="text-[13px] text-muted-foreground">
            {[when, ...extras.map((e) => `${fieldLabel(e.key)}: ${e.text}`)].filter(Boolean).join(" · ")}
          </p>
        )}
        {text && <p className="line-clamp-4 text-[13px] whitespace-pre-line text-muted-foreground"><span dir="auto">{text}</span></p>}

        {op.action === "update" && (
          <dl className="space-y-0.5 text-[13px]">
            {changesOf(op).map(({ key, from, to }) => (
              <div key={key} className="flex flex-wrap items-center gap-x-1.5">
                <dt className="text-muted-foreground">{fieldLabel(key)}</dt>
                <dd className="flex min-w-0 flex-wrap items-center gap-x-1.5">
                  {from !== undefined && (
                    <>
                      <span dir="auto" className="line-clamp-2 text-muted-foreground line-through decoration-muted-foreground/50">{from}</span>
                      <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
                    </>
                  )}
                  <span dir="auto" className="line-clamp-4 font-medium">{to}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}

        {op.action === "delete" && open && <p className="text-[13px] text-muted-foreground">{t("assistant.preview.deletes")}</p>}

        {open && op.overlaps?.map((o, i) => (
          <p key={i} className="flex items-start gap-1.5 text-[13px] text-warning">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            {t("assistant.preview.overlaps", { title: o.title, time: formatDueTime(o.time), endTime: formatDueTime(o.endTime) })}
          </p>
        ))}
        {op.status === "failed" && op.error && (
          <p className="text-[13px] text-destructive">{t(`assistant.preview.errors.${op.error.code}`, { message: op.error.message })}</p>
        )}

        {op.status === "completed" && (saved?.id || op.undo) && (
          <div className="-ms-2 flex gap-1 pt-0.5">
            {saved?.id && (
              <Button asChild variant="ghost" size="xs" className="text-muted-foreground">
                <ItemLink kind={op.kind} id={saved.id} title={saved.title}><ArrowUpRight /> {t("assistant.preview.open")}</ItemLink>
              </Button>
            )}
            {!!op.undo && (
              <Button type="button" variant="ghost" size="xs" disabled={disabled} onClick={onUndo} className="text-muted-foreground">
                <Undo2 /> {t("assistant.undo")}
              </Button>
            )}
          </div>
        )}
      </div>

      {open && itemActions && (
        <div className="-me-1.5 flex shrink-0 items-start justify-end gap-0.5 max-sm:w-full">
          {EDITABLE[op.tool] && (
            <Button type="button" variant="ghost" size="icon-sm" disabled={disabled} onClick={onEdit} aria-label={t("assistant.preview.editItem", { title })} title={t("assistant.preview.edit")} className="text-muted-foreground max-md:size-9">
              <Pencil />
            </Button>
          )}
          <Button type="button" variant="ghost" size="icon-sm" disabled={disabled} onClick={onReject} aria-label={t("assistant.preview.rejectItem", { title })} title={t("assistant.preview.reject")} className="text-muted-foreground max-md:size-9">
            <X />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={disabled}
            onClick={onApprove}
            aria-label={t(op.status === "failed" ? "assistant.preview.retryItem" : "assistant.preview.approveItem", { title })}
            title={t(op.status === "failed" ? "assistant.preview.retry" : "assistant.preview.approve")}
            className={cn("max-md:size-9", op.action === "delete" ? "text-destructive" : "text-foreground")}
          >
            {op.status === "failed" ? <RotateCcw /> : <Check />}
          </Button>
        </div>
      )}
    </div>
  );
}
