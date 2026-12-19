import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("@/components/shared/image-editor", () => ({
  ImageEditor: () => null,
}));

import { ReviewPhotoUpload } from "./review-photo-upload";

describe("ReviewPhotoUpload", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows a named remove button on each photo without needing hover", () => {
    URL.createObjectURL = vi.fn(() => "blob:photo");
    const onChange = vi.fn();
    const photos = [
      new File(["a"], "a.jpg", { type: "image/jpeg" }),
      new File(["b"], "b.jpg", { type: "image/jpeg" }),
    ];
    render(<ReviewPhotoUpload files={photos} onChange={onChange} />);

    const remove = screen.getByRole("button", { name: "Remove photo 2" });
    expect(remove.className).not.toContain("opacity-0");

    fireEvent.click(remove);
    expect(onChange).toHaveBeenCalledWith([photos[0]]);
  });
});
