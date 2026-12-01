import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

interface MoreOptionsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What is inside, shown while folded: ["Repeat", "2 tags"] */
  summary?: string[];
  label?: string;
  children: ReactNode;
}

/** Folded section of a form for the fields most people leave alone. */
function MoreOptions({ open, onOpenChange, summary = [], label, children }: MoreOptionsProps) {
  const { t } = useTranslation();
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full cursor-pointer items-center gap-2 rounded-md py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronDown className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} />
          {label ?? t("common.moreOptions")}
          {!open && summary.length > 0 && (
            <span className="truncate text-xs text-muted-foreground/80">· {summary.join(", ")}</span>
          )}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4 pt-3">{children}</CollapsibleContent>
    </Collapsible>
  );
}

export default MoreOptions;
