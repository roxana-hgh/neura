import { useState, type ReactNode } from "react";
import { format } from "date-fns";
import { AlertTriangle, Check, CircleSlash, Copy, Layers, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { formatDueTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { ActionBadge } from "@/features/assistant/components/ActionBadge";
import { ActivitySummary } from "@/features/assistant/components/ActivityTimeline";
import { CaptureReview } from "@/features/assistant/components/capture/CaptureReview";
import { MarkdownMessage } from "@/features/assistant/components/MarkdownMessage";
import { NeuraSignal } from "@/features/assistant/components/NeuraSignal";
import type { SignalState } from "@/features/assistant/lib/signal";
import type { CaptureState, ChatMessage as ChatMessageType } from "@/features/assistant/types/agent";

function CopyButton({ text }: { text: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard can be blocked (insecure origin, permissions); nothing useful to show
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={handleCopy}
      aria-label={copied ? t("assistant.copied") : t("assistant.copyMessage")}
      title={copied ? t("assistant.copied") : t("assistant.copy")}
      className="text-muted-foreground hover:text-foreground"
    >
      {copied ? <Check className="text-success" /> : <Copy />}
    </Button>
  );
}

const enter = "animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none";

/** Time and copy: on hover on desktop, always there on touch screens */
function MetaRow({ message, className, children }: { message: ChatMessageType; className?: string; children?: ReactNode }) {
  return (
    <div className={cn("flex min-h-7 items-center gap-0.5 text-xs text-muted-foreground", className)}>
      {children}
      <span className="flex items-center gap-0.5 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
        {message.content && <CopyButton text={message.content} />}
        <span className="px-1 tabular-nums">{formatDueTime(format(new Date(message.createdAt), "HH:mm"))}</span>
      </span>
    </div>
  );
}

export function UserMessage({ message }: { message: ChatMessageType }) {
  return (
    <div className={cn("group flex flex-col items-end gap-0.5", enter)}>
      <div
        dir="auto"
        className="max-w-[85%] rounded-3xl rounded-ee-lg bg-secondary px-4 py-2.5 text-[15px] leading-relaxed wrap-break-word whitespace-pre-wrap text-secondary-foreground sm:max-w-[75%]"
      >
        {message.content}
      </div>
      <MetaRow message={message} className="flex-row-reverse" />
    </div>
  );
}

/** Neura's side of the conversation: its mark, then whatever it has to say or show. */
export function NeuraRow({ signal = "idle", children, className }: { signal?: SignalState; children: ReactNode; className?: string }) {
  return (
    <div className={cn("group flex gap-2 sm:gap-3", enter, className)}>
      <NeuraSignal state={signal} className="mt-1 size-5 sm:mt-0.5 sm:size-6" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">{children}</div>
    </div>
  );
}

/** Something didn't work: what happened, and a way to try again. */
export function Problem({ text, onRetry, disabled }: { text: string; onRetry?: () => void; disabled?: boolean }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p dir="auto" className="text-[15px] leading-7">{text}</p>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onRetry}>
          <RotateCcw /> {t("assistant.tryAgain")}
        </Button>
      )}
    </div>
  );
}

interface NeuraMessageProps {
  message: ChatMessageType;
  /** The proposal's card, when it belongs under this message */
  preview?: ReactNode;
  /** The proposal was revised later; its card is under that message */
  previewMoved?: boolean;
  /** Only for the last message */
  onRetry?: () => void;
  onUndo: (index: number) => void;
  /** Something is running or being saved */
  busy: boolean;
  undoing: boolean;
  onShowSources: () => void;
  onCaptureChange: (patch: (capture: CaptureState) => CaptureState) => void;
  /** Capture cards: send the text to the chat instead */
  onAskInstead: () => void;
}

export function NeuraMessage({ message, preview, previewMoved, onRetry, onUndo, busy, undoing, onShowSources, onCaptureChange, onAskInstead }: NeuraMessageProps) {
  const { t } = useTranslation();
  const { capture, content, error } = message;
  const actions = message.actions ?? [];

  if (capture) {
    return <NeuraRow><CaptureBody capture={capture} onChange={onCaptureChange} onAskInstead={busy ? undefined : onAskInstead} /></NeuraRow>;
  }

  // the server marks how an answer ended; the words are ours, so they follow the language
  const note = error
    ? t(actions.length ? "assistant.reply.failedWithChanges" : `assistant.reply.${error}`)
    : message.cancelled
      ? t(actions.length ? "assistant.reply.cancelledWithChanges" : "assistant.reply.cancelled")
      : content ? null
      : message.proposalId ? t("assistant.reply.ready")
      : t("assistant.reply.interrupted");
  const sources = message.sources?.length ?? 0;

  return (
    <NeuraRow signal={error ? "attention" : "idle"}>
      {!!message.activities?.length && <ActivitySummary activities={message.activities} />}
      {content && <MarkdownMessage content={content} className="text-[15px] leading-7 text-foreground" />}
      {note && (error
        ? <Problem text={note} onRetry={onRetry} disabled={busy} />
        : <p className={cn("text-[15px] leading-7", message.cancelled && "text-muted-foreground")}>{note}</p>)}

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {actions.map((action, i) => (
            <ActionBadge key={i} action={action} onUndo={() => onUndo(i)} undoDisabled={undoing || busy} />
          ))}
        </div>
      )}
      {!!message.refused?.length && (
        <div className="flex gap-2 text-[13px] text-warning">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <div>
            <p className="font-medium">{t("assistant.reply.refused")}</p>
            <ul>
              {message.refused.map((r, i) => (
                <li key={i}><span dir="auto">{r.title ?? t("assistant.reply.refusedUnnamed")}</span>: {t(`assistant.reply.refusedReason.${r.reason}`)}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {preview}
      {previewMoved && <p className="text-[13px] text-muted-foreground">{t("assistant.preview.moved")}</p>}

      <MetaRow message={message} className="-ms-2 -mt-1">
        {sources > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={onShowSources} className="text-muted-foreground">
            <Layers /> {t("assistant.context.sources", { count: sources })}
          </Button>
        )}
      </MetaRow>
    </NeuraRow>
  );
}

function CaptureBody({ capture, onChange, onAskInstead }: {
  capture: CaptureState;
  onChange: NeuraMessageProps["onCaptureChange"];
  onAskInstead?: () => void;
}) {
  const { t } = useTranslation();
  const savedCount = capture.saved?.length ?? 0;

  if (capture.status === "review") {
    return (
      <>
        <p className="text-[15px] leading-7">
          {t("assistant.capture.sortedInto", { count: capture.items.length })}{" "}
          <span className="text-muted-foreground">{t("assistant.capture.check")}</span>
        </p>
        <CaptureReview
          items={capture.items}
          saved={capture.saved}
          onItemsChange={(items) => onChange((c) => ({ ...c, items }))}
          onSaved={(actions, allDone) =>
            onChange((c) => ({ ...c, status: allDone ? "saved" : "review", saved: [...(c.saved ?? []), ...actions] }))
          }
          onCancel={() => onChange((c) => ({ ...c, status: "cancelled" }))}
          onAsk={onAskInstead}
        />
      </>
    );
  }
  if (capture.status === "saved") {
    return (
      <>
        <p className="flex items-center gap-1.5 text-[15px] leading-7">
          <Check className="size-4 text-success" />
          {t("assistant.capture.savedCount", { count: savedCount })}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {capture.saved?.map((action, i) => <ActionBadge key={i} action={action} />)}
        </div>
      </>
    );
  }
  return (
    <p className="flex items-center gap-1.5 text-sm leading-7 text-muted-foreground">
      <CircleSlash className="size-3.5" />
      {savedCount ? t("assistant.capture.savedCount", { count: savedCount }) : t("assistant.capture.discarded")}
    </p>
  );
}
