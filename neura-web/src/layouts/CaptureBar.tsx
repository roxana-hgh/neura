import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowUp, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/lib/toast";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { useAssistant } from "@/features/assistant/hooks/useAssistant";
import { captureErrorMessage, useParseCapture } from "@/features/assistant/hooks/useCapture";
import { looksLikeQuestion } from "@/features/assistant/lib/captureKinds";
import { CaptureReview } from "@/features/assistant/components/capture/CaptureReview";
import type { ToolAction } from "@/features/assistant/hooks/useAssistant";
import type { CaptureItem } from "@/features/assistant/types/capture";
import { CAPTURE_BAR_ATTR, showsCaptureBar } from "@/layouts/bottomChrome";

const MAX_TEXT = 2000;
const isPhone = () => window.matchMedia("(max-width: 767px)").matches;

/**
 * The one place to put anything: a prompt bar at the bottom of every page.
 * Text is sorted by AI into tasks, events, reminders, shopping, ideas or notes and shown as editable cards
 * to confirm; a question goes to the assistant chat instead.
 */
function CaptureBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { sendMessage, isPending: chatPending } = useAssistant();
  const parse = useParseCapture();
  const keyboardInset = useKeyboardInset();

  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  // `on`: the page it was opened on; navigating away closes it
  const [reviewState, setReview] = useState<{ on: string; text: string; items: CaptureItem[]; saved: ToolAction[] } | null>(null);
  const review = reviewState?.on === pathname ? reviewState : null;
  const inputRef = useRef<HTMLTextAreaElement>(null);

  if (!showsCaptureBar(pathname)) return null;

  const askAssistant = (question: string) => {
    if (chatPending) return toast.default(t("assistant.capture.chatBusy"));
    sendMessage(question, "custom");
    setText("");
    setReview(null);
    navigate("/assistant");
  };

  const submit = () => {
    const value = text.trim();
    if (!value || parse.isPending) return;
    if (looksLikeQuestion(value)) return askAssistant(value);

    parse.mutate(value, {
      onSuccess: (result) => {
        if (result.ask) return askAssistant(value);
        setText("");
        // a second capture while reviewing adds to the same list
        setReview((prev) => {
          const open = prev?.on === pathname ? prev : null;
          return {
            on: pathname,
            text: open ? `${open.text}\n${value}` : value,
            items: [...(open?.items ?? []), ...result.items],
            saved: open?.saved ?? [],
          };
        });
        // on phones the keyboard would cover the cards
        if (isPhone()) inputRef.current?.blur();
      },
      onError: (error) => toast.error(captureErrorMessage(error)),
    });
  };

  const onSaved = (actions: ToolAction[], allDone: boolean) => {
    if (allDone) {
      const count = (review?.saved.length ?? 0) + actions.length;
      toast.success(t("assistant.capture.savedCount", { count }));
      setReview(null);
    } else {
      setReview((prev) => prev && { ...prev, saved: [...prev.saved, ...actions] });
    }
  };

  // phones: the dock hides while typing, so the bar drops to the bottom or rides on the keyboard
  const lifted = focused && isPhone();
  const bottom = lifted ? `${keyboardInset + 12}px` : undefined;

  return (
    <div
      {...{ [CAPTURE_BAR_ATTR]: "" }}
      style={bottom ? { bottom } : undefined}
      className="pointer-events-none sticky bottom-(--dock-space) z-30 mb-(--dock-space) before:pointer-events-none before:absolute before:inset-x-0 before:-top-8 before:bottom-[calc(-1*var(--dock-space))] before:bg-linear-to-t before:from-background before:via-background/85 before:to-transparent"
    >
      <div className="pointer-events-auto relative mx-auto w-full max-w-2xl px-3">
        {/* Review panel, above the bar */}
        {review && (
          <div className="absolute inset-x-3 bottom-full mb-2 flex max-h-[min(65dvh,34rem)] flex-col overflow-hidden rounded-2xl border border-border bg-popover shadow-xl shadow-black/10 animate-in fade-in slide-in-from-bottom-2 duration-200 dark:shadow-black/40">
            <div className="flex items-start gap-2.5 border-b border-border/70 px-3.5 py-2.5">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Sparkles className="size-3.5" />
              </span>
              <p className="min-w-0 flex-1 text-sm">
                <span className="font-medium">{t("assistant.capture.sortedInto", { count: review.items.length })}</span>{" "}
                <span className="text-muted-foreground">{t("assistant.capture.check")}</span>
              </p>
              <Button type="button" variant="ghost" size="icon-xs" aria-label={t("common.close")} onClick={() => setReview(null)}>
                <X />
              </Button>
            </div>
            <div className="overflow-y-auto p-2.5">
              <CaptureReview
                items={review.items}
                saved={review.saved}
                onItemsChange={(items) => setReview((prev) => prev && { ...prev, items })}
                onSaved={onSaved}
                onCancel={() => setReview(null)}
                onAsk={() => askAssistant(review.text)}
              />
            </div>
          </div>
        )}

        {parse.isPending && !review && (
          <div className="absolute inset-x-3 bottom-full mb-2 flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-popover px-3 py-1.5 text-xs shadow-md animate-in fade-in slide-in-from-bottom-1">
              <Sparkles className="size-3.5 animate-pulse text-primary" />
              <span className="text-shimmer">{t("assistant.capture.sorting")}</span>
            </span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-end gap-1 rounded-3xl border border-border bg-card/95 p-1.5 shadow-lg shadow-black/6 backdrop-blur-xl transition-[border-color,box-shadow] focus-within:border-foreground/20 focus-within:shadow-xl dark:bg-card/85 dark:shadow-black/40"
        >
          <Button asChild variant="ghost" size="icon-lg" className="shrink-0 text-primary hover:text-primary">
            <Link to="/assistant" aria-label={t("assistant.capture.openAssistant")} title={t("assistant.capture.openAssistant")}>
              <Sparkles />
            </Link>
          </Button>
          <textarea
            ref={inputRef}
            dir="auto"
            rows={1}
            value={text}
            maxLength={MAX_TEXT}
            aria-label={t("assistant.capture.label")}
            placeholder={t("assistant.capture.placeholder")}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
              if (e.key === "Escape") inputRef.current?.blur();
            }}
            className="field-sizing-content max-h-32 min-h-9 min-w-0 flex-1 resize-none bg-transparent py-1.5 text-base leading-6 outline-none placeholder:text-muted-foreground sm:text-sm"
          />
          <Button
            type="submit"
            size="icon-lg"
            aria-label={t("assistant.capture.send")}
            disabled={!text.trim() || parse.isPending}
            className="shrink-0 disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
          >
            {parse.isPending ? <Spinner /> : <ArrowUp />}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default CaptureBar;
