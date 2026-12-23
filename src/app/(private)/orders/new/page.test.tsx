import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const useAuthGuardSpy = vi.fn();
const useBlueprintOptionsSpy = vi.fn();
const createInternalOrderSpy = vi.fn();
const searchClientsSpy = vi.fn();

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: (...args: unknown[]) => useAuthGuardSpy(...args),
}));

vi.mock("@/lib/hooks/use-blueprint-options", () => ({
  useBlueprintOptions: (...args: unknown[]) => useBlueprintOptionsSpy(...args),
}));

vi.mock("@/lib/hooks/use-orders", () => ({
  useCreateInternalOrder: () => ({
    createInternalOrder: createInternalOrderSpy,
    loading: false,
  }),
  useSearchClients: () => ({
    searchClients: searchClientsSpy,
    results: [],
    loading: false,
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

vi.mock("@/components/orders/garment-type-combobox", () => ({
  GarmentTypeCombobox: (props: { id?: string; "aria-invalid"?: boolean }) => (
    <input
      readOnly
      id={props.id}
      aria-invalid={props["aria-invalid"]}
      data-testid="garment-type-combobox"
    />
  ),
}));

vi.mock("@/components/orders/additional-details-combobox", () => ({
  AdditionalDetailsCombobox: () => (
    <div data-testid="additional-details-combobox" />
  ),
}));

vi.mock("@/components/orders/fabric-type-combobox", () => ({
  FabricTypeCombobox: () => <div data-testid="fabric-type-combobox" />,
}));

vi.mock("@/components/orders/reference-image-upload", () => ({
  ReferenceImageUpload: () => <div data-testid="ref-upload" />,
}));

vi.mock("@/components/orders/measurement-selector", () => ({
  MeasurementSelector: () => <div data-testid="measurement-selector" />,
}));

vi.mock("@/components/orders/budget-input", () => ({
  BudgetInput: () => <div data-testid="budget-input" />,
}));

vi.mock("@/components/orders/voice-input", () => ({
  VoiceInput: () => <div data-testid="voice-input" />,
}));

// CountryPhoneInput runs its own GET_COUNTRIES query (covered by its own
// test). Stub it here so the page test doesn't need an Apollo provider.
vi.mock("@/components/shared/country-phone-input", () => ({
  CountryPhoneInput: ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (v: string) => void;
  }) => (
    <input
      data-testid="country-phone-input"
      aria-label="Client phone"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

import NewOrderPage from "./page";

beforeEach(() => {
  useAuthGuardSpy.mockReset();
  useBlueprintOptionsSpy.mockReset();
  createInternalOrderSpy.mockReset();
  searchClientsSpy.mockReset();
  useBlueprintOptionsSpy.mockReturnValue({
    options: { garmentTypes: [], fabricTypes: [], designFields: {} },
    loading: false,
  });
});

describe("NewOrderPage", () => {
  it("renders the loading skeleton when the auth guard isn't ready", () => {
    useAuthGuardSpy.mockReturnValue({ user: null, isReady: false });
    const { container } = render(<NewOrderPage />);
    expect(
      container.querySelectorAll("[data-slot=skeleton]").length
    ).toBeGreaterThan(0);
  });

  it("renders the editorial header with the studio eyebrow", () => {
    useAuthGuardSpy.mockReturnValue({
      user: { id: "u-1", isDesigner: true, isOnboarded: true },
      isReady: true,
    });
    render(<NewOrderPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /new order/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/^studio$/i)).toBeInTheDocument();
  });

  it("renders the three section blocks (Brief, Pricing, Recipient)", () => {
    useAuthGuardSpy.mockReturnValue({
      user: { id: "u-1", isDesigner: true, isOnboarded: true },
      isReady: true,
    });
    render(<NewOrderPage />);
    expect(
      screen.getByRole("heading", { level: 2, name: /garment details/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /budget & timeline/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /^client$/i })
    ).toBeInTheDocument();
  });

  it("toggles the client mode pills when clicked", () => {
    useAuthGuardSpy.mockReturnValue({
      user: { id: "u-1", isDesigner: true, isOnboarded: true },
      isReady: true,
    });
    render(<NewOrderPage />);
    const externalPill = screen.getByRole("button", { name: /external/i });
    expect(externalPill).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(externalPill);
    expect(externalPill).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/client name/i)).toBeInTheDocument();
    expect(screen.getByText(/client phone/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/kwame mensah/i)).toBeInTheDocument();
  });

  it("shows the email field alongside phone in External mode", () => {
    // External clients may have signed up with email instead of phone -
    // both fields are now first-class so the designer can reach either
    // kind of client.
    useAuthGuardSpy.mockReturnValue({
      user: { id: "u-1", isDesigner: true, isOnboarded: true },
      isReady: true,
    });
    render(<NewOrderPage />);
    fireEvent.click(screen.getByRole("button", { name: /external/i }));
    expect(screen.getByText(/client email/i)).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(/ama@example\.com/i)
    ).toBeInTheDocument();
  });

  it("shows what is missing when Create order is pressed on an empty form", () => {
    useAuthGuardSpy.mockReturnValue({
      user: { id: "u-1", isDesigner: true, isOnboarded: true },
      isReady: true,
    });
    render(<NewOrderPage />);
    expect(screen.queryByText("Choose a garment type.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /create order/i }));
    expect(screen.getByText("Choose a garment type.")).toBeInTheDocument();
    expect(screen.getByText("Pick a completion deadline.")).toBeInTheDocument();
    const garment = screen.getByTestId("garment-type-combobox");
    expect(garment).toHaveAttribute("aria-invalid", "true");
    expect(garment).toHaveFocus();
    expect(createInternalOrderSpy).not.toHaveBeenCalled();
  });
});
