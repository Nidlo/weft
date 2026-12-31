import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { saveSpy } = vi.hoisted(() => ({
  saveSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
}));

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [saveSpy, { loading: false }],
}));
vi.mock("@/lib/hooks/use-specializations", () => ({
  useSpecializations: () => ({
    specializations: [
      { slug: "beading", name: "Beading" },
      { slug: "kente", name: "Kente" },
    ],
  }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value?: string;
    onValueChange: (value: string) => void;
    children: React.ReactNode;
  }) => (
    <select
      aria-label="Availability"
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
    >
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  SelectItem: ({
    value,
    children,
  }: {
    value: string;
    children: React.ReactNode;
  }) => <option value={value}>{children}</option>,
}));

import { MemberDetailsDialog } from "./member-details-dialog";
import type { GqlAtelierMember } from "@/types/graphql";

const kojo: GqlAtelierMember = {
  userId: "u-kojo",
  name: "Kojo",
  avatarUrl: null,
  roleId: null,
  roleName: null,
  isOwner: false,
  isYou: false,
  joinedAt: null,
  skills: ["beading"],
  availability: "available",
  awayUntil: null,
  openWork: 0,
};

beforeEach(() => {
  saveSpy.mockReset();
});

describe("MemberDetailsDialog", () => {
  it("saves skills and an away date", async () => {
    saveSpy.mockResolvedValue({});
    const onClose = vi.fn();
    render(
      <MemberDetailsDialog atelierId="a1" member={kojo} onClose={onClose} />
    );

    expect(screen.getByRole("button", { name: "Beading" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.queryByLabelText("Away until")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Kente" }));
    fireEvent.change(screen.getByLabelText("Availability"), {
      target: { value: "away" },
    });
    fireEvent.change(screen.getByLabelText("Away until"), {
      target: { value: "2027-01-05" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(saveSpy).toHaveBeenCalledWith({
      variables: {
        atelierId: "a1",
        userId: "u-kojo",
        skills: ["beading", "kente"],
        availability: "away",
        awayUntil: "2027-01-05",
      },
    });
  });

  it("shows the server's refusal", async () => {
    saveSpy.mockRejectedValue(
      new Error("You don't have permission to change this member")
    );
    render(
      <MemberDetailsDialog atelierId="a1" member={kojo} onClose={vi.fn()} />
    );

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You don't have permission to change this member"
    );
  });
});
