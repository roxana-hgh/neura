import { AlertCircle, ArrowLeft, Bell, Check, Cloud, Loader2, MoreVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SaveStatus } from "@/features/notes/hooks/useNoteAutosave";
import { NOTE_COLOR_OPTIONS, NOTE_COLORS } from "@/features/notes/utils/colorMapper";
import type { colors } from "@/types/color";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface NoteEditorHeaderProps {
  status: SaveStatus;
  color: colors;
  onColorChange: (color: colors) => void;
  onBack: () => void;
  onRetry: () => void;
  onDelete: () => void;
  /** Set once the note is saved (a reminder needs its id) */
  onRemind?: () => void;
}

function NoteEditorHeader({
  status,
  color,
  onColorChange,
  onBack,
  onRetry,
  onDelete,
  onRemind,
}: NoteEditorHeaderProps) {
  const { t } = useTranslation();
  return (
    <div className="flex h-14 items-center gap-1 px-2 sm:px-3">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="gap-1.5 rounded-full px-2.5"
        onClick={onBack}
      >
        <ArrowLeft className="size-[18px]" />
        <span className="hidden sm:inline">{t("notes.header.notes")}</span>
      </Button>

      <div className="flex-1" />

      <SaveIndicator status={status} onRetry={onRetry} />

      {/* Note color */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label={t("notes.header.noteColor")}
            title={t("notes.header.noteColor")}
          >
            <span
              className={cn(
                "size-5 rounded-full ring-2 ring-background ring-offset-1 ring-offset-border",
                NOTE_COLORS[color].swatch
              )}
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto rounded-xl p-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">{t("notes.header.noteColor")}</p>
          <div className="grid grid-cols-4 gap-2">
            {NOTE_COLOR_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                title={NOTE_COLORS[value].label}
                aria-label={NOTE_COLORS[value].label}
                onClick={() => onColorChange(value)}
                className={cn(
                  "flex size-8 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-110",
                  NOTE_COLORS[value].swatch,
                  color === value && "ring-2 ring-foreground ring-offset-2 ring-offset-popover"
                )}
              >
                {color === value && <Check className="size-4 text-white drop-shadow" />}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label={t("notes.header.moreOptions")}
          >
            <MoreVertical className="size-[18px]" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          {onRemind && (
            <DropdownMenuItem onSelect={onRemind}>
              <Bell /> {t("notes.header.remindMe")}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2 /> {t("notes.header.deleteNote")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function SaveIndicator({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  const { t } = useTranslation();
  if (status === "idle") return null;

  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="me-1 flex cursor-pointer items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive"
      >
        <AlertCircle className="size-3.5" />
        {t("notes.header.notSaved")}
      </button>
    );
  }

  const saving = status === "saving" || status === "pending";
  return (
    <span
      className="me-1 flex items-center gap-1.5 px-1 text-xs text-muted-foreground"
      aria-live="polite"
    >
      {saving ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Cloud className="size-3.5" />
      )}
      {saving ? t("notes.header.saving") : t("notes.header.saved")}
    </span>
  );
}

export default NoteEditorHeader;
