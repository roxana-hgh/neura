import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { OperationEditor } from "@/features/assistant/components/preview/OperationEditor";
import { OperationRow } from "@/features/assistant/components/preview/OperationRow";
import { useProposalActions } from "@/features/assistant/hooks/useProposals";
import { ITEM_KINDS } from "@/features/assistant/lib/itemKinds";
import { dayOf, dayText, EDITABLE } from "@/features/assistant/lib/operationFields";
import type { Operation, Proposal, ProposalStatus } from "@/features/assistant/types/agent";

const STATUS_TONE: Record<ProposalStatus, string> = {
  draft: "text-info",
  executing: "text-signal",
  completed: "text-success",
  partial: "text-warning",
  failed: "text-destructive",
  rejected: "text-muted-foreground",
};

const TALLY = ["completed", "failed", "rejected", "undone", "draft"] as const;

/** After a decision the buttons may change under the cursor; a double click must not press the new one. */
const DECISION_GAP_MS = 700;

/** Several days: one group per day, in order. Otherwise a single unnamed group. */
function groupByDay(operations: Operation[]) {
  const days = new Map<string, Operation[]>();
  operations.forEach((op) => days.set(dayOf(op) ?? "", [...(days.get(dayOf(op) ?? "") ?? []), op]));
  if (days.size < 2) return [{ day: null, operations }];
  return [...days].sort(([a], [b]) => (a || "9").localeCompare(b || "9")).map(([day, ops]) => ({ day, operations: ops }));
}

interface ActionPreviewProps {
  proposal: Proposal;
  /** A request is running, which may still change this draft */
  locked?: boolean;
  /** Puts the cursor in the composer, where the draft can be changed by asking */
  onRevise: () => void;
}

/**
 * Changes waiting for the user: what exactly would happen, and approve / edit / reject for all of it
 * or one by one. Always shows the server's state, so a draft never looks saved.
 */
export function ActionPreview({ proposal, locked, onRevise }: ActionPreviewProps) {
  const { t } = useTranslation();
  const { approve, reject, edit, undo, busy } = useProposalActions(proposal);
  const [editingId, setEditingId] = useState<string | null>(null);

  const justDecided = useRef(false);
  const decide = (run: () => void) => {
    if (justDecided.current) return;
    justDecided.current = true;
    setTimeout(() => { justDecided.current = false; }, DECISION_GAP_MS);
    run();
  };

  const { operations } = proposal;
  const applying = approve.isPending || proposal.status === "executing";
  const status: ProposalStatus = applying ? "executing" : proposal.status;
  // "completed" also covers changes that were taken back afterwards
  const allUndone = status === "completed" && !operations.some((o) => o.status === "completed");
  const disabled = busy || applying || !!locked;

  const drafts = operations.filter((o) => o.status === "draft");
  const failed = operations.filter((o) => o.status === "failed");
  const single = operations.length === 1;
  const groups = groupByDay(operations);
  const kinds = [...new Set(operations.map((o) => ITEM_KINDS[o.kind].label))].join(" · ");
  const editing = operations.find((o) => o.id === editingId && (o.status === "draft" || o.status === "failed"));
  const editableSingle = single && !!EDITABLE[operations[0].tool];

  // while approving, the rows being saved say so; which of them has finished comes with the answer
  const pendingIds = approve.isPending ? approve.variables ?? drafts.map((o) => o.id) : [];
  const shown = (op: Operation): Operation => (pendingIds.includes(op.id) ? { ...op, status: "executing", overlaps: undefined } : op);

  const onlyDeletes = drafts.length > 0 && drafts.every((o) => o.action === "delete");
  const approveLabel = onlyDeletes
    ? t("assistant.preview.approveDelete", { count: drafts.length })
    : single ? t("assistant.preview.approve")
    : drafts.length === operations.length ? t("assistant.preview.approveAll", { count: drafts.length })
    : t("assistant.preview.approveRest", { count: drafts.length });

  return (
    <section aria-label={proposal.title} className="overflow-hidden rounded-2xl border border-border bg-card">
      <header className="flex items-start gap-3 px-4 pt-3.5 pb-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">{kinds}</p>
          <h3 className="text-[15px] font-semibold wrap-break-word"><span dir="auto">{proposal.title}</span></h3>
          {proposal.summary && <p className="mt-0.5 text-[13px] text-muted-foreground"><span dir="auto">{proposal.summary}</span></p>}
        </div>
        <span role="status" className={cn("mt-0.5 inline-flex shrink-0 items-center gap-1.5 text-xs font-medium", allUndone ? "text-muted-foreground" : STATUS_TONE[status])}>
          {status === "executing" ? <Spinner className="size-3" /> : <span className="size-1.5 rounded-full bg-current" />}
          {allUndone ? t("assistant.undone") : t(`assistant.preview.status.${status}`)}
        </span>
      </header>

      {groups.map(({ day, operations: ops }) => (
        <div key={day ?? "all"} className="border-t border-border/70">
          {day !== null && (
            <h4 className="px-4 pt-3 text-xs font-medium text-muted-foreground">{day ? dayText(day) : t("assistant.preview.noDate")}</h4>
          )}
          <div className="divide-y divide-border/50">
            {ops.map((op) =>
              editing?.id === op.id ? (
                <OperationEditor
                  key={op.id}
                  operation={op}
                  saving={edit.isPending}
                  onCancel={() => setEditingId(null)}
                  onSave={(args) => edit.mutate({ opId: op.id, args }, { onSuccess: () => setEditingId(null) })}
                />
              ) : (
                <OperationRow
                  key={op.id}
                  operation={shown(op)}
                  hideDay={!!day}
                  itemActions={!single}
                  disabled={disabled}
                  onApprove={() => decide(() => approve.mutate([op.id]))}
                  onReject={() => decide(() => reject.mutate([op.id]))}
                  onEdit={() => setEditingId(op.id)}
                  onUndo={() => decide(() => undo.mutate(op.id))}
                />
              ),
            )}
          </div>
        </div>
      ))}

      <footer className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border/70 px-4 py-3">
        <p className="min-w-0 flex-1 basis-48 text-xs text-muted-foreground">
          {!applying && !single && drafts.length < operations.length && (
            <span className="block font-medium text-foreground">
              {TALLY.map((s) => ({ s, count: operations.filter((o) => o.status === s).length }))
                .filter(({ count }) => count > 0)
                .map(({ s, count }) => t(`assistant.preview.tally.${s}`, { count }))
                .join(" · ")}
            </span>
          )}
          {status === "draft" && t("assistant.preview.notSaved")}
          {status === "rejected" && t("assistant.preview.rejectedNote")}
          {(status === "failed" || status === "partial") && t("assistant.preview.failedNote")}
        </p>
        {!editing && !applying && (
          <div className="flex flex-wrap items-center justify-end gap-1.5 max-sm:w-full">
            {status !== "completed" && (
              <Button type="button" variant="ghost" size="sm" disabled={locked} onClick={onRevise} className="text-muted-foreground">
                {t("assistant.preview.revise")}
              </Button>
            )}
            {(drafts.length > 0 || failed.length > 0) && (
              <>
                {editableSingle && (
                  <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => setEditingId(operations[0].id)}>
                    {t("assistant.preview.edit")}
                  </Button>
                )}
                <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => decide(() => reject.mutate(undefined))}>
                  {t(!drafts.length ? "assistant.preview.leave" : single ? "assistant.preview.reject" : "assistant.preview.rejectAll")}
                </Button>
              </>
            )}
            {drafts.length > 0 ? (
              <Button type="button" size="sm" variant={onlyDeletes ? "destructive" : "default"} disabled={disabled} onClick={() => decide(() => approve.mutate(drafts.map((o) => o.id)))}>
                {approveLabel}
              </Button>
            ) : failed.length > 0 && (
              <Button type="button" size="sm" disabled={disabled} onClick={() => decide(() => approve.mutate(failed.map((o) => o.id)))}>
                {single ? t("assistant.preview.retry") : t("assistant.preview.retryFailed", { count: failed.length })}
              </Button>
            )}
          </div>
        )}
      </footer>
    </section>
  );
}
