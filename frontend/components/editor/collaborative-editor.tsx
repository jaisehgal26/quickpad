"use client";

import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { defaultKeymap } from "@codemirror/commands";
import { yCollab } from "y-codemirror.next";
import * as Y from "yjs";
import type { NoteCollaboration } from "@/lib/collaboration";

interface CollaborativeEditorProps {
  collab: NoteCollaboration;
  readOnly?: boolean;
  onChange?: (content: string) => void;
}

export function CollaborativeEditor({
  collab,
  readOnly,
  onChange,
}: CollaborativeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const ytext = collab.ytext;
    const undoManager = new Y.UndoManager(ytext);

    const updateHandler = (update: Uint8Array, origin: unknown) => {
      if (origin !== "remote" && !readOnly) {
        collab.sendUpdate(update);
      }
    };
    collab.ydoc.on("update", updateHandler);

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChange?.(update.state.doc.toString());
      }
    });

    const state = EditorState.create({
      doc: ytext.toString(),
      extensions: [
        // Undo/redo come from yCollab's Yjs UndoManager only. A second CodeMirror history()
        // bound the same keys and could undo remote edits out of order.
        keymap.of(defaultKeymap),
        placeholder("Start writing…"),
        yCollab(ytext, null, { undoManager }),
        EditorView.lineWrapping,
        EditorView.editable.of(!readOnly),
        EditorState.readOnly.of(!!readOnly),
        updateListener,
        EditorView.theme({
          "&": { height: "100%", fontSize: "17px", minHeight: "0" },
          ".cm-scroller": {
            fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
            lineHeight: "inherit",
            overflow: "auto",
            height: "100%",
          },
          ".cm-content": { padding: "36px 0", caretColor: "var(--ui-primary-text)" },
          ".cm-line": { padding: "0 clamp(1.25rem, 6vw, 3.5rem)" },
          ".cm-placeholder": { color: "var(--ui-muted)" },
          "&.cm-focused": { outline: "none" },
          ".cm-gutters": { display: "none" },
        }),
      ],
    });

    const view = new EditorView({ state, parent: containerRef.current });

    return () => {
      collab.ydoc.off("update", updateHandler);
      view.destroy();
      undoManager.destroy();
    };
  }, [collab, readOnly, onChange]);

  return (
    <div
      ref={containerRef}
      className="note-text h-full min-h-0 w-full flex-1"
      aria-label="Note editor"
    />
  );
}
