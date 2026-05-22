import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

// react-image-crop touches layout APIs that jsdom doesn't provide. We
// stub it to a thin shell so we can exercise toolbar / dialog logic
// without needing a real browser.
vi.mock("react-image-crop", () => ({
  default: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="mock-cropper">{children}</div>
  ),
}));

vi.mock("react-image-crop/dist/ReactCrop.css", () => ({}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

import { ImageEditor } from "./image-editor";

function makeFile(name = "photo.png"): File {
  return new File([new Uint8Array([1, 2, 3])], name, { type: "image/png" });
}

beforeEach(() => {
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

  it("opens with rotate controls and no forced aspect when given a file", () => {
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
    // The hint to the user mentions no shape being forced - a regression
    // check so we never quietly reintroduce a "preferred size".
    expect(screen.getByText(/no shape is forced/i)).toBeInTheDocument();
  });

  it("fires onSkip with the original file when 'Skip editing' is clicked", () => {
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
