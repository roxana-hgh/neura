import { useState } from "react";
import { format } from "date-fns";
import { AlertTriangle, Check, CircleSlash, Copy, RotateCcw, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ChatMessage as ChatMessageType } from "@/features/assistant/hooks/useAssistant";
import { MarkdownMessage } from "@/features/assistant/components/MarkdownMessage";
import { ActionBadge } from "@/features/assistant/components/ActionBadge";
import { CaptureReview } from "@/features/assistant/components/capture/CaptureReview";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  message: ChatMessageType;
  onRetry?: (id: string) => void;
  retryDisabled?: boolean;
  /** Capture cards: edits, saved, cancelled */
  onUpdate?: (id: string, patch: (message: ChatMessageType) => Partial<ChatMessageType>) => void;
  /** Capture cards: send the text to the chat instead */
  onAskInstead?: (id: string) => void;
}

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
      {copied ? <Check className="text-emerald-500" /> : <Copy />}
    </Button>
  );
}

/** The assistant's mark beside each reply */
export function AssistantAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/15",
        className,
      )}
    >
      <Sparkles className="size-3.5" />
    </span>
  );
}

const enter = "animate-in fade-in slide-in-from-bottom-2 duration-300";

export function ChatMessage({ message, onRetry, retryDisabled, onUpdate, onAskInstead }: ChatMessageProps) {
  const { t } = useTranslation();
  const isUser = message.role === "user";
  const time = message.createdAt ? format(message.createdAt, "HH:mm") : null;

  // Shown on hover on desktop, always visible on touch screens
  const metaRow = (
    <div
      className={cn(
        "flex items-center gap-0.5 text-[11px] text-muted-foreground transition-opacity",
        "md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100",
        isUser && "flex-row-reverse",
      )}
    >
      {message.content && <CopyButton text={message.content} />}
      {time && <span className="px-1 tabular-nums">{time}</span>}
    </div>
  );

  if (isUser) {
    return (
      <div className={cn("group flex flex-col items-end gap-0.5", enter)}>
        <div
          dir="auto"
          className="max-w-[85%] whitespace-pre-wrap wrap-break-word rounded-3xl rounded-ee-lg bg-secondary px-4 py-2.5 text-[15px] leading-relaxed text-secondary-foreground sm:max-w-[75%]"
        >
          {message.content}
        </div>
        {metaRow}
      </div>
    );
  }

  if (message.error) {
    return (
      <div className={cn("flex gap-3", enter)}>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="size-3.5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2 pt-0.5">
          <p dir="auto" className="text-[15px] leading-relaxed text-foreground">
            {message.content}
          </p>
          {message.retry && onRetry && (
            <Button type="button" variant="outline" size="xs" disabled={retryDisabled} onClick={() => onRetry(message.id)}>
              <RotateCcw /> {t("assistant.tryAgain")}
            </Button>
          )}
        </div>
      </div>
    );
  }

  const capture = message.capture;
  if (capture) {
    const savedCount = capture.saved?.length ?? 0;
    return (
      <div className={cn("flex gap-3", enter)}>
        <AssistantAvatar />
        <div className="min-w-0 flex-1 space-y-2.5 pt-0.5">
          {capture.status === "review" && (
            <>
              <p className="text-[15px] leading-7">
                {t("assistant.capture.sortedInto", { count: capture.items.length })}{" "}
                <span className="text-muted-foreground">{t("assistant.capture.check")}</span>
              </p>
              <CaptureReview
                className="rounded-2xl border border-border/70 bg-muted/30 p-2.5"
                items={capture.items}
                saved={capture.saved}
                onItemsChange={(items) => onUpdate?.(message.id, (m) => ({ capture: { ...m.capture!, items } }))}
                onSaved={(actions, allDone) =>
                  onUpdate?.(message.id, (m) => ({
                    capture: {
                      ...m.capture!,
                      status: allDone ? "saved" : "review",
                      saved: [...(m.capture?.saved ?? []), ...actions],
                    },
                  }))
                }
                onCancel={() => onUpdate?.(message.id, (m) => ({ capture: { ...m.capture!, status: "cancelled" } }))}
                onAsk={onAskInstead ? () => onAskInstead(message.id) : undefined}
              />
            </>
          )}
          {capture.status === "saved" && (
            <>
              <p className="flex items-center gap-1.5 text-[15px] leading-7">
                <Check className="size-4 text-emerald-500" />
                {t("assistant.capture.savedCount", { count: savedCount })}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {capture.saved?.map((action, i) => (
                  <ActionBadge key={i} action={action} />
                ))}
              </div>
            </>
          )}
          {capture.status === "cancelled" && (
            <p className="flex items-center gap-1.5 text-sm leading-7 text-muted-foreground">
              <CircleSlash className="size-3.5" />
              {savedCount ? t("assistant.capture.savedCount", { count: savedCount }) : t("assistant.capture.discarded")}
            </p>
          )}
        </div>
      </div>
    );
  }

  const actions = message.actions ?? [];

  return (
    <div className={cn("group flex gap-3", enter)}>
      <AssistantAvatar />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 pt-0.5">
        <MarkdownMessage content={message.content} className="text-[15px] leading-7 text-foreground" />

        {actions.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {actions.map((action, i) => (
              <ActionBadge key={i} action={action} />
            ))}
          </div>
        )}

        <div className="-ms-1.5 -mt-1">{metaRow}</div>
      </div>
    </div>
  );
}
