import { useTranslation } from "react-i18next";
import { AssistantAvatar } from "@/features/assistant/components/ChatMessage";

export function TypingIndicator({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 animate-in fade-in duration-300">
      <AssistantAvatar className="animate-pulse" />
      <span className="text-shimmer text-[15px] leading-7">{label ?? t("assistant.thinking")}</span>
    </div>
  );
}
