"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Upload,
  Video,
  X,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { classifyPose, type PoseVariant } from "@/lib/pose/classify-pose";
import { fileToImage, usePoseDetector } from "@/lib/pose/use-pose-detector";
import { cn } from "@/lib/utils";

// Camera capture pulls in the MediaPipe VIDEO landmarker. Keep it out of
// this field's chunk; only fetch it when the user taps "Use camera".
const PoseCameraCapture = dynamic(
  () => import("./pose-camera-capture").then((m) => m.PoseCameraCapture),
  { ssr: false }
);

interface Props {
  id: string;
  label: string;
  required?: boolean;
  /** Which pose this photo should contain - drives the on-device check. */
  variant: PoseVariant;
  file: File | null;
  onChange: (file: File | null) => void;
}

type CheckState =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "ok" }
  | { kind: "warn"; issue: string }
  // Model unavailable / decode failed - we silently accept the file. The
  // server still runs its own pose checks (`degradedModes`); this is only
  // an early nudge, never a gate.
  | { kind: "skipped" };

/**
 * File-picker for a Fitscan photo that runs an on-device pose sanity
 * check after selection. The check is advisory only: the file is accepted
 * immediately on pick, and any warning is dismissible. Detection runs
 * 100% locally - the picked image is only ever uploaded later via the
 * existing measurement mutation, never sent anywhere by this component.
 */
export function PoseCheckedPhotoField({
  id,
  label,
  required,
  variant,
  file,
  onChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { ensureReady, detectImage } = usePoseDetector();
  const [check, setCheck] = useState<CheckState>({ kind: "idle" });
  const [cameraOpen, setCameraOpen] = useState(false);

  const runCheck = useCallback(
    async (picked: File) => {
      setCheck({ kind: "checking" });
      const ready = await ensureReady();
      if (!ready) {
        setCheck({ kind: "skipped" });
        return;
      }
      const img = await fileToImage(picked);
      if (!img) {
        setCheck({ kind: "skipped" });
        return;
      }
      const landmarks = detectImage(img);
      const result = classifyPose(landmarks, variant);
      setCheck(
        result.ok
          ? { kind: "ok" }
          : { kind: "warn", issue: result.issues[0] ?? "" }
      );
    },
    [ensureReady, detectImage, variant]
  );

  const handlePick = (picked: File | null) => {
    // Accept immediately - never block the user on the check.
    onChange(picked);
    if (picked) {
      void runCheck(picked);
    } else {
      setCheck({ kind: "idle" });
    }
  };

  const reopenPicker = () => {
    onChange(null);
    setCheck({ kind: "idle" });
    if (inputRef.current) {
      inputRef.current.value = "";
      inputRef.current.click();
    }
  };

  const handleCameraCapture = (captured: File) => {
    setCameraOpen(false);
    onChange(captured);
    // The live overlay only fires the capture once the pose held correct,
    // so it's already validated - mark it good without re-running the
    // still check.
    setCheck({ kind: "ok" });
  };

  if (cameraOpen) {
    return (
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <Label>{label}</Label>
          <span className="text-p2 text-muted-foreground">
            {required ? "Mandatory" : "Optional"}
          </span>
        </div>
        <PoseCameraCapture
          variant={variant}
          onCapture={handleCameraCapture}
          onCancel={() => setCameraOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        <span className="text-p2 text-muted-foreground">
          {required ? "Mandatory" : "Optional"}
        </span>
      </div>
      <label
        htmlFor={id}
        className={cn(
          "border-border bg-card/40 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-4",
          "hover:border-copper/50 hover:bg-card transition-colors",
          "has-[+input:focus-visible]:ring-ring has-[+input:focus-visible]:ring-offset-background has-[+input:focus-visible]:ring-2 has-[+input:focus-visible]:ring-offset-2",
          file && "border-foreground/30 bg-card"
        )}
      >
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
            file
              ? "bg-foreground text-background ring-transparent"
              : "bg-secondary text-foreground ring-border"
          )}
        >
          {file ? (
            <CheckCircle2 className="size-4" aria-hidden />
          ) : (
            <Camera className="size-4" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-p1 truncate font-medium">
            {file ? file.name : "Tap to choose a photo"}
          </p>
          <p className="text-muted-foreground text-p2" aria-live="polite">
            {check.kind === "checking"
              ? "Checking your pose..."
              : check.kind === "ok"
                ? "Pose looks good"
                : file
                  ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
                  : "JPEG, PNG, or WebP"}
          </p>
        </div>
        <Upload className="text-muted-foreground size-4 shrink-0" aria-hidden />
      </label>
      <Input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-required={required || undefined}
        className="sr-only h-px w-px"
        onChange={(e) => handlePick(e.target.files?.[0] ?? null)}
      />

      <button
        type="button"
        onClick={() => setCameraOpen(true)}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background text-p2 inline-flex min-h-11 items-center gap-1.5 rounded-md font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      >
        <Video className="size-3.5" aria-hidden />
        Use camera with a live pose guide
      </button>

      {check.kind === "warn" && (
        <div
          role="status"
          className="border-status-warning-soft bg-status-warning-soft/40 flex items-start gap-3 rounded-xl border p-3"
        >
          <AlertTriangle
            className="text-status-warning-fg mt-0.5 size-4 shrink-0"
            aria-hidden
          />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-p1 font-medium">
              This doesn&apos;t look like the {label.toLowerCase()} yet
            </p>
            <p className="text-muted-foreground text-p2 leading-relaxed">
              {check.issue} You can still use this photo - accuracy may just be
              lower.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="relative after:absolute after:-inset-1.5"
                onClick={reopenPicker}
              >
                Pick another
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="relative after:absolute after:-inset-1.5"
                onClick={() => setCheck({ kind: "ok" })}
              >
                <X className="size-3" aria-hidden />
                Use anyway
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
