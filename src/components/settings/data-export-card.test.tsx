import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const requestExport = vi.fn();
const toastError = vi.fn();

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [requestExport, { loading: false }],
}));
vi.mock("sonner", () => ({
  toast: { error: (message: string) => toastError(message) },
}));

import { DataExportCard } from "./data-export-card";

beforeEach(() => {
  requestExport.mockReset().mockResolvedValue({});
  toastError.mockReset();
});

describe("DataExportCard", () => {
  it("asks for the export and says where the link is going", async () => {
    render(<DataExportCard email="efua@example.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Email me a link" }));

    expect(await screen.findByText("efua@example.test")).toBeInTheDocument();
    expect(requestExport).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("button", { name: "Email me a link" })
    ).not.toBeInTheDocument();
  });

  it("shows the server's reason and keeps the button when refused", async () => {
    requestExport.mockRejectedValue(new Error("Please try again in 5 hours."));
    render(<DataExportCard email="efua@example.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Email me a link" }));

    await vi.waitFor(() => expect(toastError).toHaveBeenCalledTimes(1));
    expect(
      screen.getByRole("button", { name: "Email me a link" })
    ).toBeInTheDocument();
  });

  it("asks a phone-only user to add an email first", () => {
    render(<DataExportCard email={null} />);

    expect(
      screen.getByRole("link", { name: "Add an email address" })
    ).toHaveAttribute("href", "/profile/edit");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
