import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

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

import { ReferenceImageUpload } from "./reference-image-upload";

describe("ReferenceImageUpload", () => {
  it("removes a photo and its public id with the always-present button", () => {
    const onChange = vi.fn();
    const onIds = vi.fn();
    render(
      <ReferenceImageUpload
        images={[
          "https://ik.imagekit.io/x/a.jpg",
          "https://ik.imagekit.io/x/b.jpg",
        ]}
        onChange={onChange}
        publicIds={["a", "b"]}
        onPublicIdsChange={onIds}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove image 1" }));
    expect(onChange).toHaveBeenCalledWith(["https://ik.imagekit.io/x/b.jpg"]);
    expect(onIds).toHaveBeenCalledWith(["b"]);
  });

  it("offers upload as a keyboard-reachable button", () => {
    render(<ReferenceImageUpload images={[]} onChange={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: "Upload reference images" })
    ).toBeInTheDocument();
  });
});
