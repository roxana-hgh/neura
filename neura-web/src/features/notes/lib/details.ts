import { mergeAttributes } from "@tiptap/core";
import { Details, DetailsContent } from "@tiptap/extension-details";
import type { ViewMutationRecord } from "@tiptap/pm/view";
import i18n from "@/i18n/i18n";

/**
 * Toggle blocks whose open / closed state lives only in the document (`open` attr).
 *
 * The stock node views keep a second copy of that state in the DOM (a `hidden`
 * attribute on the content that is flipped by an event). ProseMirror recreates the
 * content's node view while typing (mobile keyboards / IME compose every word), and
 * a fresh one always starts hidden, so an open toggle collapsed as soon as you typed
 * in it. Here the wrapper's `is-open` class is derived from `node.attrs.open` on
 * every create / update, and the content is hidden by CSS (see `.note-prose`).
 */
export const NoteDetails = Details.extend({
  addCommands() {
    return {
      ...this.parent?.(),
      // A new toggle starts open, so the text it wraps (or what you type next) stays visible
      setDetails:
        () =>
        ({ state, chain }) => {
          const range = state.selection.$from.blockRange(state.selection.$to);
          if (!range) return false;
          const slice = state.doc.slice(range.start, range.end);
          if (!state.schema.nodes.detailsContent.contentMatch.matchFragment(slice.content)) return false;
          return chain()
            .insertContentAt(
              { from: range.start, to: range.end },
              {
                type: this.name,
                attrs: { open: true },
                content: [{ type: "detailsSummary" }, { type: "detailsContent", content: slice.toJSON()?.content || [] }],
              }
            )
            .setTextSelection(range.start + 2)
            .run();
        },
    };
  },

  addNodeView() {
    return ({ editor, getPos, node: initialNode, HTMLAttributes }) => {
      const { openClassName } = this.options;
      let node = initialNode;

      const dom = document.createElement("div");
      const attributes = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, { "data-type": this.name });
      Object.entries(attributes).forEach(([key, value]) => {
        // `open` is shown through the class, not as an attribute on the wrapper
        if (key !== "open") dom.setAttribute(key, String(value));
      });

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.contentEditable = "false";
      const content = document.createElement("div");
      dom.append(toggle, content);

      const render = () => {
        const isOpen = Boolean(node.attrs.open);
        dom.classList.toggle(openClassName, isOpen);
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute("aria-label", i18n.t(isOpen ? "notes.editor.toggleCollapse" : "notes.editor.toggleExpand"));
      };
      render();

      // Keep the caret where it is (and the mobile keyboard open)
      toggle.addEventListener("mousedown", (e) => e.preventDefault());
      toggle.addEventListener("click", () => {
        const pos = typeof getPos === "function" ? getPos() : undefined;
        if (pos === undefined) return;
        if (!editor.isEditable) {
          // read-only: flip it locally without changing the document
          node = node.type.create({ ...node.attrs, open: !node.attrs.open }, node.content);
          render();
          return;
        }
        editor
          .chain()
          .command(({ tr }) => {
            const current = tr.doc.nodeAt(pos);
            if (current?.type !== this.type) return false;
            tr.setNodeMarkup(pos, undefined, { ...current.attrs, open: !current.attrs.open });
            return true;
          })
          .focus(undefined, { scrollIntoView: false })
          .run();
      });

      return {
        dom,
        contentDOM: content,
        ignoreMutation(mutation: ViewMutationRecord) {
          if (mutation.type === "selection") return false;
          return toggle.contains(mutation.target) || !dom.contains(mutation.target) || dom === mutation.target;
        },
        update: (updatedNode) => {
          if (updatedNode.type !== this.type) return false;
          node = updatedNode;
          render();
          return true;
        },
      };
    };
  },
});

/** Plain `div[data-type="detailsContent"]`: no node view, so nothing to fall out of sync */
export const NoteDetailsContent = DetailsContent.extend({
  addNodeView() {
    return null;
  },
});
