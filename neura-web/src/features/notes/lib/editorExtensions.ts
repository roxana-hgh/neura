import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { DetailsSummary } from "@tiptap/extension-details";
import { NoteDetails, NoteDetailsContent } from "@/features/notes/lib/details";
import { NoteCodeBlock } from "@/features/notes/lib/codeBlock";
import { LinkEmbed } from "@/features/notes/lib/linkEmbed";
import { NoteTextDirection } from "@/features/notes/lib/textDirection";
import i18n from "@/i18n/i18n";

// StarterKit v3 already ships Link, Underline, ListKeymap and TrailingNode
export const noteExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    // replaced by NoteCodeBlock (syntax highlighting)
    codeBlock: false,
    link: {
      openOnClick: false,
      autolink: true,
      defaultProtocol: "https",
    },
  }),
  Image.configure({ inline: false, allowBase64: true }),
  Placeholder.configure({
    // the summary of a toggle block shows its own hint even when the caret is elsewhere (see .note-prose CSS)
    includeChildren: true,
    showOnlyCurrent: false,
    placeholder: ({ node }) => (node.type.name === "detailsSummary" ? i18n.t("notes.editor.togglePlaceholder") : i18n.t("notes.editor.placeholder")),
  }),
  NoteCodeBlock,
  // Collapsible "toggle" blocks; the open / closed state is saved with the note
  NoteDetails.configure({ persist: true, HTMLAttributes: { class: "note-details" } }),
  DetailsSummary,
  NoteDetailsContent,
  LinkEmbed,
  TaskList,
  TaskItem.configure({ nested: true }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  NoteTextDirection,
  TextStyle,
  Color,
  Highlight.configure({ multicolor: true }),
];

export const TEXT_COLORS = [
  { get label() { return i18n.t("notes.editor.colors.default"); }, value: "" },
  { get label() { return i18n.t("notes.editor.colors.red"); }, value: "#ef4444" },
  { get label() { return i18n.t("notes.editor.colors.orange"); }, value: "#f97316" },
  { get label() { return i18n.t("notes.editor.colors.amber"); }, value: "#d97706" },
  { get label() { return i18n.t("notes.editor.colors.green"); }, value: "#16a34a" },
  { get label() { return i18n.t("notes.editor.colors.blue"); }, value: "#3b82f6" },
  { get label() { return i18n.t("notes.editor.colors.purple"); }, value: "#a855f7" },
  { get label() { return i18n.t("notes.editor.colors.pink"); }, value: "#ec4899" },
  { get label() { return i18n.t("notes.editor.colors.gray"); }, value: "#71717a" },
];

// Translucent so highlighted text stays readable in light and dark themes
export const HIGHLIGHT_COLORS = [
  { get label() { return i18n.t("notes.editor.colors.none"); }, value: "" },
  { get label() { return i18n.t("notes.editor.colors.yellow"); }, value: "rgba(250, 204, 21, 0.4)" },
  { get label() { return i18n.t("notes.editor.colors.green"); }, value: "rgba(74, 222, 128, 0.35)" },
  { get label() { return i18n.t("notes.editor.colors.blue"); }, value: "rgba(96, 165, 250, 0.35)" },
  { get label() { return i18n.t("notes.editor.colors.pink"); }, value: "rgba(244, 114, 182, 0.35)" },
  { get label() { return i18n.t("notes.editor.colors.purple"); }, value: "rgba(192, 132, 252, 0.35)" },
  { get label() { return i18n.t("notes.editor.colors.orange"); }, value: "rgba(251, 146, 60, 0.4)" },
];
