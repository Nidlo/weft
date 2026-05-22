"use client";

import { useCallback, useRef, useState } from "react";

interface PendingResolver {
  resolve: (file: File | null) => void;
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
  state: { file: File | null };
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
 *
 * Intentionally takes no options. The editor itself enforces no aspect
 * ratio at all - users can crop to any shape, or skip and ship the
 * full image. Designers asked us to stop dictating the output size.
 */
export function useImageEditor(): UseImageEditorReturn {
  const [state, setState] = useState<{ file: File | null }>({ file: null });
  const resolverRef = useRef<PendingResolver | null>(null);

  const openEditor = useCallback((file: File): Promise<File | null> => {
    return new Promise<File | null>((resolve) => {
      resolverRef.current = { resolve };
      setState({ file });
    });
  }, []);

  const settle = useCallback((value: File | null) => {
    const resolver = resolverRef.current;
    resolverRef.current = null;
    setState({ file: null });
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
