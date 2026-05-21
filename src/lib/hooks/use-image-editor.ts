"use client";

import { useCallback, useRef, useState } from "react";

interface Options {
  /** Force a fixed aspect ratio (e.g. `1` for avatars). Free crop when omitted. */
  aspect?: number;
}

interface PendingResolver {
  resolve: (file: File | null) => void;
}

interface EditorState {
  file: File | null;
  aspect: number | undefined;
}

export interface UseImageEditorReturn {
  /**
   * Open the editor on a file and resolve with:
   *  - the edited File (user hit "Use this photo")
   *  - the original File (user hit "Skip editing")
   *  - null (user cancelled / closed)
   *
   * Designed for multi-file flows: call it sequentially per File so the
   * user crops each one in turn. Returning null from a queue iteration
   * is a signal the parent should abort the rest of the batch.
   */
  openEditor: (file: File) => Promise<File | null>;
  /** Bind into JSX so the modal can render. */
  state: EditorState;
  onConfirm: (file: File) => void;
  onSkip: (file: File) => void;
  onCancel: () => void;
}

/**
 * Promise-based wrapper around the ImageEditor dialog. The parent
 * renders <ImageEditor {...editor.state} onConfirm={editor.onConfirm}
 * onSkip={editor.onSkip} onCancel={editor.onCancel} /> once; every
 * `openEditor(file)` returns a Promise that resolves when the user
 * commits or cancels.
 */
export function useImageEditor(options: Options = {}): UseImageEditorReturn {
  const [state, setState] = useState<EditorState>({
    file: null,
    aspect: options.aspect,
  });
  const resolverRef = useRef<PendingResolver | null>(null);

  const openEditor = useCallback(
    (file: File): Promise<File | null> => {
      return new Promise<File | null>((resolve) => {
        resolverRef.current = { resolve };
        setState({ file, aspect: options.aspect });
      });
    },
    [options.aspect]
  );

  const settle = useCallback((value: File | null) => {
    const resolver = resolverRef.current;
    resolverRef.current = null;
    setState((prev) => ({ ...prev, file: null }));
    if (resolver) resolver.resolve(value);
  }, []);

  const onConfirm = useCallback(
    (file: File) => {
      settle(file);
    },
    [settle]
  );

  const onSkip = useCallback(
    (file: File) => {
      settle(file);
    },
    [settle]
  );

  const onCancel = useCallback(() => {
    settle(null);
  }, [settle]);

  return { openEditor, state, onConfirm, onSkip, onCancel };
}
