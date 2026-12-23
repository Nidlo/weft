import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const logSpy = vi.fn();
vi.mock("@apollo/client/react", () => ({
  useMutation: () => [logSpy, { loading: false }],
}));

import { WhatsappUpdateButton } from "./whatsapp-update-button";

const ORDER = {
  id: "0190abcd-3f4e-7000-a000-12343f9a2c1b",
  status: "sewing",
  clientWhatsappNumber: "233241234567",
  clientDisplayName: "Ama Mensah",
  client: { firstName: "Ama" },
};

beforeEach(() => {
  logSpy.mockReset();
  logSpy.mockResolvedValue({ data: { logManualWhatsappSend: true } });
});

describe("<WhatsappUpdateButton />", () => {
  it("is hidden when the client gave no WhatsApp number", () => {
    const { container } = render(
      <WhatsappUpdateButton order={{ ...ORDER, clientWhatsappNumber: null }} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("opens the client's chat with the update typed in", () => {
    render(<WhatsappUpdateButton order={ORDER} />);

    const link = screen.getByRole("link", { name: /send update on whatsapp/i });
    const href = link.getAttribute("href") ?? "";
    expect(href.startsWith("https://wa.me/233241234567?text=")).toBe(true);
    expect(decodeURIComponent(href.split("?text=")[1])).toBe(
      `Hi Ama, your Nidlo order NID-3F9A2C1B is now Sewing. Track it here: ${window.location.origin}/orders/${ORDER.id}`
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("logs the tap without blocking the link", () => {
    render(<WhatsappUpdateButton order={{ ...ORDER, client: null }} />);

    fireEvent.click(
      screen.getByRole("link", { name: /send update on whatsapp/i })
    );

    expect(logSpy).toHaveBeenCalledWith({ variables: { orderId: ORDER.id } });
  });

  it("greets a walk-in client by the first name on the order", () => {
    render(<WhatsappUpdateButton order={{ ...ORDER, client: null }} />);

    const href = screen.getByRole("link").getAttribute("href") ?? "";
    expect(decodeURIComponent(href)).toContain("Hi Ama,");
  });
});
