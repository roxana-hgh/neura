import { Extension } from "@tiptap/core";

export type BlockDirection = "ltr" | "rtl";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    blockDirection: {
      /** Force the selected blocks to read left-to-right or right-to-left; `null` = automatic */
      setBlockDirection: (dir: BlockDirection | null) => ReturnType;
    };
  }
}

// Text blocks get the direction; list items and quotes too, so bullets / the quote bar move to the right side
const TEXT_TYPES = ["paragraph", "heading", "detailsSummary"];
const WRAPPER_TYPES = ["listItem", "taskItem", "blockquote"];

/**
 * Per-block text direction, saved as a `dir` attribute in the note's HTML.
 * Without one, every block keeps choosing its own direction from its first
 * strong character (`unicode-bidi: plaintext` in `.note-prose`).
 */
export const NoteTextDirection = Extension.create({
  name: "blockDirection",

  addGlobalAttributes() {
    return [
      {
        types: [...TEXT_TYPES, ...WRAPPER_TYPES],
        attributes: {
          dir: {
            default: null,
            parseHTML: (el) => {
              const dir = el.getAttribute("dir");
              return dir === "ltr" || dir === "rtl" ? dir : null;
            },
            renderHTML: (attrs) => (attrs.dir ? { dir: attrs.dir } : {}),
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setBlockDirection:
        (dir) =>
        ({ tr, state, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          tr.doc.nodesBetween(from, to, (node, pos) => {
            if (!TEXT_TYPES.includes(node.type.name) && !WRAPPER_TYPES.includes(node.type.name)) return;
            changed = true;
            if (dispatch && node.attrs.dir !== dir) tr.setNodeMarkup(pos, undefined, { ...node.attrs, dir });
          });
          return changed;
        },
    };
  },
});
