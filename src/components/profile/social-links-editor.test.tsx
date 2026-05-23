import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";

import { SocialLinksEditor } from "./social-links-editor";
import type { SocialLinksMap } from "@/lib/utils/social-links";

function Harness({ initial }: { initial?: SocialLinksMap }) {
  const [value, setValue] = useState<SocialLinksMap>(initial ?? {});
  return <SocialLinksEditor value={value} onChange={setValue} />;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("SocialLinksEditor", () => {
  it("renders every platform from the catalog", () => {
    render(<Harness />);
    expect(screen.getByLabelText("Instagram")).toBeInTheDocument();
    expect(screen.getByLabelText("TikTok")).toBeInTheDocument();
    expect(screen.getByLabelText("Website")).toBeInTheDocument();
    expect(screen.getByLabelText("WhatsApp Business")).toBeInTheDocument();
    expect(screen.getByLabelText("Threads")).toBeInTheDocument();
  });

  it("seeds existing values into the inputs", () => {
    render(
      <Harness initial={{ instagram: { value: "adwoa", public: true } }} />
    );
    expect(screen.getByLabelText("Instagram")).toHaveValue("adwoa");
  });

  it("public switch is disabled until the user enters a value", () => {
    render(<Harness />);
    const igSwitch = screen.getByRole("switch", {
      name: /make instagram public/i,
    });
    expect(igSwitch).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Instagram"), {
      target: { value: "@adwoa" },
    });

    expect(igSwitch).toBeEnabled();
  });

  it("toggling public flips the switch state", () => {
    render(
      <Harness initial={{ instagram: { value: "adwoa", public: false } }} />
    );
    const igSwitch = screen.getByRole("switch", {
      name: /make instagram public/i,
    });
    expect(igSwitch).toHaveAttribute("aria-checked", "false");

    fireEvent.click(igSwitch);

    expect(igSwitch).toHaveAttribute("aria-checked", "true");
  });

  it("clearing the input drops the entry (public state resets)", () => {
    render(
      <Harness initial={{ instagram: { value: "adwoa", public: true } }} />
    );
    fireEvent.change(screen.getByLabelText("Instagram"), {
      target: { value: "" },
    });
    expect(
      screen.getByRole("switch", { name: /make instagram public/i })
    ).toBeDisabled();
  });
});
