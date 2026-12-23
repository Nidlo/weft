"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

// Chromium fires `beforeinstallprompt` with a custom event that exposes a
// `prompt()` method we can call later. The DOM lib types ship without it.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISSED_FLAG = "nidlo:pwa:install-dismissed";

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    // Safari iOS exposes a non-standard property when launched from home screen.
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

function readInitialDismissed(): boolean {
  if (typeof window === "undefined") return true;
  if (isStandalone()) return true;
  try {
    return localStorage.getItem(DISMISSED_FLAG) === "1";
  } catch {
    return false;
  }
}

export function PwaInstallPrompt() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(readInitialDismissed);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isStandalone()) return;

    const handler = (e: Event) => {
      // Stop the browser's default mini-infobar; we'll surface our own.
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);

    const installedHandler = () => {
      setEvent(null);
      try {
        localStorage.setItem(DISMISSED_FLAG, "1");
      } catch {
        // Best-effort - non-fatal.
      }
    };
    window.addEventListener("appinstalled", installedHandler);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  const handleInstall = async () => {
    if (!event) return;
    await event.prompt();
    const choice = await event.userChoice;
    setEvent(null);
    if (choice.outcome === "accepted" || choice.outcome === "dismissed") {
      try {
        localStorage.setItem(DISMISSED_FLAG, "1");
      } catch {
        // Best-effort - non-fatal.
      }
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISSED_FLAG, "1");
    } catch {
      // Best-effort - non-fatal.
    }
  };

  if (!event || dismissed) return null;

  return (
    <div
      className="bg-card text-card-foreground border-border/60 fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md flex-col gap-3 rounded-xl border p-4 shadow-[var(--shadow-3)] md:bottom-4"
      role="region"
      aria-label="Install Nidlo"
    >
      <div className="flex items-center gap-3">
        <div className="bg-primary/10 flex size-10 shrink-0 items-center justify-center rounded-full">
          <Download aria-hidden="true" className="text-primary size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-p3 font-semibold">Install Nidlo</p>
          <p className="text-p2 text-muted-foreground">
            Faster launch and push notifications.
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="min-h-11 sm:min-h-8"
          onClick={handleDismiss}
        >
          Not now
        </Button>
        <Button
          size="sm"
          className="min-h-11 sm:min-h-8"
          onClick={handleInstall}
        >
          Install
        </Button>
      </div>
    </div>
  );
}
