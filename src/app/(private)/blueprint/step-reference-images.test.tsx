import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const setField = vi.fn();
const IMAGES = [
  { url: "https://ik.imagekit.io/x/a.jpg", publicId: "a", name: "kaba.jpg" },
  { url: "https://ik.imagekit.io/x/b.jpg", publicId: "b", name: "slit.jpg" },
];

vi.mock("@/lib/stores/blueprint", () => ({
  useBlueprintStore: () => ({ referenceImages: IMAGES, setField }),
}));

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [vi.fn()],
}));

vi.mock("@/lib/hooks/use-image-editor", () => ({
  useImageEditor: () => ({
    state: { file: null },
    openEditor: vi.fn(),
    onConfirm: vi.fn(),
    onSkip: vi.fn(),
    onCancel: vi.fn(),
  }),
}));

vi.mock("@/components/shared/image-editor", () => ({
  ImageEditor: () => null,
}));

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));

import { StepReferenceImages } from "./step-reference-images";

beforeEach(() => setField.mockReset());

describe("StepReferenceImages", () => {
  it("removes a photo with its always-present Remove button", () => {
    render(<StepReferenceImages />);
    fireEvent.click(screen.getByRole("button", { name: "Remove kaba.jpg" }));
    expect(setField).toHaveBeenCalledWith("referenceImages", [IMAGES[1]]);
  });

  it("shows how many of the five photos are used", () => {
    render(<StepReferenceImages />);
    expect(screen.getByText("/ 5 images").parentElement).toHaveTextContent(
      "2/ 5 images"
    );
    expect(screen.getByText("Optional")).toBeInTheDocument();
  });
});
