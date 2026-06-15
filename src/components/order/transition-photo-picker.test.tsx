import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { TransitionPhotoPicker } from "./transition-photo-picker";

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

const makeFile = (name: string, type = "image/jpeg", sizeKb = 50): File => {
  const blob = new Blob([new Uint8Array(sizeKb * 1024)], { type });
  return new File([blob], name, { type });
};

beforeEach(() => {
  if (!URL.createObjectURL) {
    Object.defineProperty(URL, "createObjectURL", { value: () => "blob:fake" });
  }
});

describe("TransitionPhotoPicker", () => {
  it("renders empty state with the add button and counter", () => {
    render(<TransitionPhotoPicker files={[]} onChange={vi.fn()} />);

    expect(
      screen.getByRole("button", { name: /add progress photo/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/0\/5/)).toBeInTheDocument();
  });

  it("calls onChange with the picked files", () => {
    const onChange = vi.fn();
    const { container } = render(
      <TransitionPhotoPicker files={[]} onChange={onChange} />
    );
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;

    const a = makeFile("a.jpg");
    const b = makeFile("b.png", "image/png");
    fireEvent.change(input, { target: { files: [a, b] } });

    expect(onChange).toHaveBeenCalledWith([a, b]);
  });

  it("caps the combined selection at 5 files", () => {
    const existing = [makeFile("1.jpg"), makeFile("2.jpg"), makeFile("3.jpg")];
    const onChange = vi.fn();
    const { container } = render(
      <TransitionPhotoPicker files={existing} onChange={onChange} />
    );
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [makeFile("4.jpg"), makeFile("5.jpg"), makeFile("6.jpg")],
      },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toHaveLength(5);
  });

  it("hides the add button when 5 files are present", () => {
    render(
      <TransitionPhotoPicker
        files={[
          makeFile("1.jpg"),
          makeFile("2.jpg"),
          makeFile("3.jpg"),
          makeFile("4.jpg"),
          makeFile("5.jpg"),
        ]}
        onChange={vi.fn()}
      />
    );

    expect(
      screen.queryByRole("button", { name: /add progress photo/i })
    ).not.toBeInTheDocument();
    expect(screen.getByText(/5\/5/)).toBeInTheDocument();
  });

  it("removes a file when the remove X is clicked", () => {
    const files = [makeFile("a.jpg"), makeFile("b.jpg")];
    const onChange = vi.fn();
    render(<TransitionPhotoPicker files={files} onChange={onChange} />);

    fireEvent.click(
      screen.getByRole("button", { name: /remove progress photo 1/i })
    );

    expect(onChange).toHaveBeenCalledWith([files[1]]);
  });

  it("rejects unsupported mime types", async () => {
    const { toast } = await import("sonner");
    const onChange = vi.fn();
    const { container } = render(
      <TransitionPhotoPicker files={[]} onChange={onChange} />
    );
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [makeFile("evil.gif", "image/gif")] },
    });

    expect(toast.error).toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });
});
