import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const useAuthGuardSpy = vi.fn();
const useBlueprintStoreSpy = vi.fn();

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: (...args: unknown[]) => useAuthGuardSpy(...args),
}));

vi.mock("@/lib/stores/blueprint", () => ({
  useBlueprintStore: () => useBlueprintStoreSpy(),
}));

const useQuerySpy = vi.fn<
  () => { data?: unknown; error?: unknown; loading?: boolean }
>(() => ({ data: undefined }));
const mutateSpy = vi.fn<(options?: unknown) => Promise<unknown>>(() =>
  Promise.resolve({ data: undefined })
);
vi.mock("@apollo/client/react", () => ({
  useMutation: () => [mutateSpy, { loading: false }],
  useQuery: () => useQuerySpy(),
}));

// The wizard now also consumes the blueprint-draft hooks (save-as-draft
// + revise mode). Stub the hook module so the test doesn't need Apollo's
// useQuery; the create-order path under test is unaffected by them.
vi.mock("@/lib/hooks/use-blueprint-drafts", () => ({
  useCreateBlueprintDraft: () => ({
    createBlueprintDraft: vi.fn(),
    loading: false,
  }),
  useReviseBlueprintDraft: () => ({
    reviseBlueprintDraft: vi.fn(),
    loading: false,
  }),
  useBlueprintDraft: () => ({ draft: null, loading: false }),
}));

const searchClientsSpy = vi.fn<(q: string) => void>();
const useSearchClientsReturn = {
  searchClients: (q: string) => searchClientsSpy(q),
  results: [] as { id: string; fullName: string; phone: string }[],
  loading: false,
};
vi.mock("@/lib/hooks/use-orders", () => ({
  useSearchClients: () => useSearchClientsReturn,
}));

const searchParamsSpy = vi.fn<(k: string) => string | null>(() => null);
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => ({ get: (k: string) => searchParamsSpy(k) }),
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

vi.mock("./step-garment", () => ({
  StepGarment: () => <div data-testid="step-garment" />,
}));
vi.mock("./step-design", () => ({
  StepDesign: () => <div data-testid="step-design" />,
}));
vi.mock("./step-reference-images", () => ({
  StepReferenceImages: () => <div data-testid="step-references" />,
}));
vi.mock("./step-fabric", () => ({
  StepFabric: () => <div data-testid="step-fabric" />,
}));
const stepMeasurementsSpy = vi.fn();
vi.mock("./step-measurements", () => ({
  StepMeasurements: (props: { clientId?: string | null }) => {
    stepMeasurementsSpy(props);
    return (
      <div
        data-testid="step-measurements"
        data-client-id={props.clientId ?? ""}
      />
    );
  },
}));
vi.mock("./step-budget", () => ({
  StepBudget: () => <div data-testid="step-budget" />,
}));
vi.mock("./step-review", () => ({
  StepReview: () => <div data-testid="step-review" />,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { toast } from "sonner";
import BlueprintPage from "./page";

const USER = { id: "u-1", isOnboarded: true };

function makeStore(overrides: Record<string, unknown> = {}) {
  return {
    step: 0,
    setStep: vi.fn(),
    setField: vi.fn(),
    reset: vi.fn(),
    designerId: "designer-1",
    designerSlug: "",
    garmentType: "",
    garmentTypeOther: "",
    occasion: "",
    designDetails: {},
    additionalDetails: [],
    freeText: "",
    referenceImages: [],
    fabricType: "",
    fabricTypeOther: "",
    fabricColour: "",
    fabricColourHex: "",
    clientProvidingFabric: false,
    fabricNotes: "",
    measurementSource: "",
    measurementId: "",
    budgetMin: "",
    budgetMax: "",
    deadline: "",
    notes: "",
    ...overrides,
  };
}

beforeEach(() => {
  useAuthGuardSpy.mockReset();
  useBlueprintStoreSpy.mockReset();
  useBlueprintStoreSpy.mockReturnValue(makeStore());
  stepMeasurementsSpy.mockReset();
  searchParamsSpy.mockReset();
  searchParamsSpy.mockReturnValue(null);
  useQuerySpy.mockReset();
  useQuerySpy.mockReturnValue({ data: undefined });
  useSearchClientsReturn.results = [];
  useSearchClientsReturn.loading = false;
});

describe("BlueprintPage", () => {
  it("renders the loading skeleton while the auth guard isn't ready", () => {
    useAuthGuardSpy.mockReturnValue({ user: null, isReady: false });
    const { container } = render(<BlueprintPage />);
    expect(
      container.querySelectorAll("[data-slot=skeleton]").length
    ).toBeGreaterThan(0);
  });

  it("renders the editorial OnboardingShell with the blueprint title", () => {
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    render(<BlueprintPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /build your blueprint/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/^custom order$/i)).toBeInTheDocument();
  });

  it("renders the step indicator with all 7 step labels", () => {
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    render(<BlueprintPage />);
    [
      "Garment",
      "Design",
      "References",
      "Fabric",
      "Fit",
      "Budget",
      "Review",
    ].forEach((label) => {
      expect(screen.getAllByText(label).length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders StepGarment when step is 0", () => {
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    useBlueprintStoreSpy.mockReturnValue(makeStore({ step: 0 }));
    render(<BlueprintPage />);
    expect(screen.getByTestId("step-garment")).toBeInTheDocument();
  });

  it("renders StepReview when step is 6", () => {
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    useBlueprintStoreSpy.mockReturnValue(makeStore({ step: 6 }));
    render(<BlueprintPage />);
    expect(screen.getByTestId("step-review")).toBeInTheDocument();
  });

  it("routes a designer with no client context to the client picker (not the wizard)", () => {
    useAuthGuardSpy.mockReturnValue({
      user: { ...USER, isDesigner: true },
      isReady: true,
    });
    render(<BlueprintPage />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /who are you designing this for/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Search clients" })
    ).toBeInTheDocument();
    expect(screen.queryByTestId("step-garment")).not.toBeInTheDocument();
  });

  it("passes pitchClient through to StepMeasurements when the URL is in pitch mode", () => {
    useAuthGuardSpy.mockReturnValue({
      user: { ...USER, isDesigner: true },
      isReady: true,
    });
    searchParamsSpy.mockImplementation((k: string) =>
      k === "pitchClient" ? "client-42" : null
    );
    useBlueprintStoreSpy.mockReturnValue(makeStore({ step: 4 }));
    render(<BlueprintPage />);
    expect(stepMeasurementsSpy).toHaveBeenCalledWith({ clientId: "client-42" });
  });

  it("resets the persisted store on a fresh entry (no draft, no pitch, no designer)", () => {
    const store = makeStore();
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    useBlueprintStoreSpy.mockReturnValue(store);
    render(<BlueprintPage />);
    expect(store.reset).toHaveBeenCalledTimes(1);
  });

  it("does NOT reset the store when revising a draft", () => {
    const store = makeStore();
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    useBlueprintStoreSpy.mockReturnValue(store);
    searchParamsSpy.mockImplementation((k: string) =>
      k === "reviseDraft" ? "draft-7" : null
    );
    render(<BlueprintPage />);
    expect(store.reset).not.toHaveBeenCalled();
  });

  it("stores the designer's user id, not the slug from the URL", () => {
    const store = makeStore({ designerId: "", designerSlug: "" });
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    useBlueprintStoreSpy.mockReturnValue(store);
    searchParamsSpy.mockImplementation((k: string) =>
      k === "designer" ? "ama-couture" : null
    );
    useQuerySpy.mockReturnValue({
      data: { designer: { id: "designer-uuid-9", fullName: "Ama" } },
    });

    render(<BlueprintPage />);

    expect(store.setField).toHaveBeenCalledWith(
      "designerId",
      "designer-uuid-9"
    );
    expect(store.setField).toHaveBeenCalledWith("designerSlug", "ama-couture");
  });

  it("asks before replacing a saved blueprint for another designer", () => {
    const store = makeStore({
      designerId: "designer-uuid-1",
      designerSlug: "kofi-tailors",
    });
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    useBlueprintStoreSpy.mockReturnValue(store);
    searchParamsSpy.mockImplementation((k: string) =>
      k === "designer" ? "ama-couture" : null
    );
    useQuerySpy.mockReturnValue({
      data: { designer: { id: "designer-uuid-9", fullName: "Ama" } },
    });

    render(<BlueprintPage />);

    expect(screen.getByText(/start a new blueprint\?/i)).toBeInTheDocument();
    expect(store.setField).not.toHaveBeenCalledWith(
      "designerId",
      "designer-uuid-9"
    );
    screen.getByRole("button", { name: /start a new one/i }).click();
    expect(store.reset).toHaveBeenCalled();
  });

  it("explains a designer link that does not resolve", () => {
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    searchParamsSpy.mockImplementation((k: string) =>
      k === "designer" ? "nobody" : null
    );
    useQuerySpy.mockReturnValue({ data: undefined, error: new Error("x") });

    render(<BlueprintPage />);

    expect(
      screen.getByText(/couldn't load this designer/i)
    ).toBeInTheDocument();
  });

  it("orders from the atelier named in the link", async () => {
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    useBlueprintStoreSpy.mockReturnValue(
      makeStore({
        step: 6,
        designerSlug: "ama",
        garmentType: "dress",
        budgetMin: "150",
        budgetMax: "500",
        deadline: "2027-02-01",
      })
    );
    searchParamsSpy.mockImplementation((k: string) =>
      k === "designer" ? "ama" : k === "atelier" ? "atelier-1" : null
    );
    useQuerySpy.mockReturnValue({
      data: { designer: { id: "designer-1" } },
    });

    render(<BlueprintPage />);
    fireEvent.click(screen.getByRole("button", { name: /confirm & submit/i }));

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            input: expect.objectContaining({
              designerId: "designer-1",
              atelierId: "atelier-1",
            }),
          },
        })
      )
    );
  });

  it("says when a designer on vacation is back and keeps the blueprint", async () => {
    const reset = vi.fn();
    const reason = "This designer is away. Back on 12 Jan.";
    useAuthGuardSpy.mockReturnValue({ user: USER, isReady: true });
    useBlueprintStoreSpy.mockReturnValue(
      makeStore({ step: 6, designerSlug: "ama", garmentType: "dress", reset })
    );
    searchParamsSpy.mockImplementation((k: string) =>
      k === "designer" ? "ama" : null
    );
    useQuerySpy.mockReturnValue({ data: { designer: { id: "designer-1" } } });
    mutateSpy.mockRejectedValueOnce(new Error(reason));

    render(<BlueprintPage />);
    fireEvent.click(screen.getByRole("button", { name: /confirm & submit/i }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(reason));
    expect(reset).not.toHaveBeenCalled();
  });
});
