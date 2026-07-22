"use client";

import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { yCollab } from "y-codemirror.next";
import * as Y from "yjs";
import type { NoteCollaboration } from "@/lib/collaboration";

interface CollaborativeEditorProps {
  collab: NoteCollaboration;
  readOnly?: boolean;
  mono?: boolean;
  onChange?: (content: string) => void;
}

export function CollaborativeEditor({
  collab,
  readOnly,
  mono = false,
  onChange,
}: CollaborativeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const ytext = collab.ytext;
    const undoManager = new Y.UndoManager(ytext);

    const updateHandler = (update: Uint8Array, origin: unknown) => {
      if (origin !== "remote") {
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
        history(),
        markdown(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        placeholder("Start writing…"),
        yCollab(ytext, null, { undoManager }),
        EditorView.lineWrapping,
        EditorView.editable.of(!readOnly),
        EditorState.readOnly.of(!!readOnly),
        updateListener,
        EditorView.theme({
          "&": { height: "100%", fontSize: "16px", minHeight: "50vh" },
          ".cm-scroller": {
            fontFamily: mono
              ? "var(--font-geist-mono), monospace"
              : "var(--font-geist-sans), system-ui, sans-serif",
            lineHeight: "1.7",
          },
          ".cm-content": { padding: "8px 0" },
          "&.cm-focused": { outline: "none" },
          ".cm-gutters": { display: "none" },
        }),
      ],
    });

    const view = new EditorView({ state, parent: containerRef.current });

    const textObserver = () => onChange?.(ytext.toString());
    ytext.observe(textObserver);

    return () => {
      collab.ydoc.off("update", updateHandler);
      ytext.unobserve(textObserver);
      view.destroy();
    };
  }, [collab, readOnly, mono, onChange]);

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[50vh] w-full"
      aria-label="Note editor"
    />
  );
}
