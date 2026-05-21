import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

// react-easy-crop touches DOM APIs that jsdom doesn't provide (image
// decoding via blob URLs, layout measurements). We stub it to a thin
// shell so we can exercise the surrounding toolbar / dialog logic
// without needing a real browser.
vi.mock("react-easy-crop", () => ({
  default: () => <div data-testid="mock-cropper" />,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

import { ImageEditor } from "./image-editor";

function makeFile(name = "photo.png"): File {
  return new File([new Uint8Array([1, 2, 3])], name, { type: "image/png" });
}

beforeEach(() => {
  // jsdom's URL.createObjectURL doesn't exist; the editor relies on it
  // to feed react-easy-crop. Stub it to a no-op URL.
  if (typeof URL.createObjectURL !== "function") {
    Object.defineProperty(URL, "createObjectURL", {
      writable: true,
      value: () => "blob:mock",
    });
  }
  if (typeof URL.revokeObjectURL !== "function") {
    Object.defineProperty(URL, "revokeObjectURL", {
      writable: true,
      value: () => undefined,
    });
  }
});

describe("<ImageEditor />", () => {
  it("renders nothing when no file is supplied", () => {
    render(
      <ImageEditor
        file={null}
        onConfirm={vi.fn()}
        onSkip={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.queryByText(/edit photo/i)).not.toBeInTheDocument();
  });

  it("opens with the cropper and toolbar when given a file", () => {
    render(
      <ImageEditor
        file={makeFile()}
        onConfirm={vi.fn()}
        onSkip={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText(/edit photo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/rotate left/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/rotate right/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/zoom/i)).toBeInTheDocument();
  });

  it("fires onSkip with the original file when 'Skip editing' is clicked", () => {
    // Why this matters: a user who's happy with the photo as-is should
    // be able to bypass cropping with one click and not get an edited
    // copy. The skip path MUST pass the SAME File reference through.
    const file = makeFile("original.jpg");
    const onSkip = vi.fn();
    render(
      <ImageEditor
        file={file}
        onConfirm={vi.fn()}
        onSkip={onSkip}
        onCancel={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /skip editing/i }));
    expect(onSkip).toHaveBeenCalledWith(file);
  });

  it("fires onCancel when the user closes the dialog", () => {
    const onCancel = vi.fn();
    render(
      <ImageEditor
        file={makeFile()}
        onConfirm={vi.fn()}
        onSkip={vi.fn()}
        onCancel={onCancel}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(onCancel).toHaveBeenCalled();
  });
});
