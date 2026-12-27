import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ITEM_KINDS } from "@/features/assistant/lib/itemKinds";
import { useAssistantStore } from "@/features/assistant/stores/assistantStore";
import type { ItemKind } from "@/features/assistant/types/agent";

interface ItemLinkProps {
  kind: ItemKind;
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}

/** Opens a saved item: a task in its dialog, right here; anything else on its page. */
export function ItemLink({ kind, id, title, className, children }: ItemLinkProps) {
  const { t } = useTranslation();
  const openTask = useAssistantStore((s) => s.openTask);
  const label = t("assistant.context.open", { title });
  const path = ITEM_KINDS[kind].path?.(id);
  return path ? (
    <Link to={path} aria-label={label} className={className}>{children}</Link>
  ) : (
    <button type="button" aria-label={label} onClick={() => openTask(id)} className={className}>{children}</button>
  );
}
