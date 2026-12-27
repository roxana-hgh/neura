import { RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

/** A section whose data didn't arrive: says so, instead of looking empty. */
export default function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 py-1 text-[13px] text-muted-foreground">
      <span>{t("dashboard.loadFailed")}</span>
      <Button size="sm" variant="outline" onClick={onRetry}>
        <RotateCcw /> {t("dashboard.retry")}
      </Button>
    </div>
  );
}
