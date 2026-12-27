import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";
import { useAssistant } from "@/features/assistant/hooks/useAssistant";
import type { AssistantMode } from "@/features/assistant/lib/modes";
import { useAssistantStore } from "@/features/assistant/stores/assistantStore";
import type { MentionRef } from "@/features/assistant/types/agent";

/**
 * Asks Neura from another page: a new conversation (so an open draft elsewhere is never revised by it),
 * sent at once and shown on /assistant.
 */
export function useAskNeura() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { sendMessage } = useAssistant();

  return useCallback(
    (text: string, mode?: AssistantMode, references?: MentionRef[]) => {
      const { run, openConversation } = useAssistantStore.getState();
      if (run) return void toast.default(t("assistant.capture.chatBusy"));
      openConversation(null);
      if (sendMessage(text, mode, references)) navigate("/assistant");
    },
    [navigate, sendMessage, t],
  );
}
