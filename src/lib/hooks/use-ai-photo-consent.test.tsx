import { useEffect } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

const grantSpy = vi.fn();
vi.mock("@apollo/client/react", () => ({
  useMutation: () => [grantSpy, { loading: false }],
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

import {
  useAiPhotoConsent,
  type AiPhotoConsentOutcome,
} from "./use-ai-photo-consent";

let ask: () => Promise<AiPhotoConsentOutcome>;

function Harness({
  onReady,
}: {
  onReady: (askConsent: () => Promise<AiPhotoConsentOutcome>) => void;
}) {
  const { askConsent, consentDialog } = useAiPhotoConsent();
  useEffect(() => onReady(askConsent), [askConsent, onReady]);
  return consentDialog;
}

const exposeAsk = (askConsent: () => Promise<AiPhotoConsentOutcome>) => {
  ask = askConsent;
};

beforeEach(() => {
  grantSpy.mockReset();
});

describe("useAiPhotoConsent", () => {
  it("records consent and returns its id when the user accepts", async () => {
    grantSpy.mockResolvedValue({
      data: { grantAiPhotoConsent: { id: "c-1" } },
    });
    render(<Harness onReady={exposeAsk} />);

    let outcome: Promise<AiPhotoConsentOutcome>;
    act(() => {
      outcome = ask();
    });
    fireEvent.click(await screen.findByRole("checkbox"));
    fireEvent.click(
      screen.getByRole("button", { name: /accept and continue/i })
    );

    await expect(outcome!).resolves.toBe("c-1");
    expect(grantSpy).toHaveBeenCalledTimes(1);
  });

  it("returns null without recording consent when the user says no", async () => {
    render(<Harness onReady={exposeAsk} />);

    let outcome: Promise<AiPhotoConsentOutcome>;
    act(() => {
      outcome = ask();
    });
    fireEvent.click(await screen.findByRole("button", { name: /no thanks/i }));

    await expect(outcome!).resolves.toBeNull();
    expect(grantSpy).not.toHaveBeenCalled();
  });

  it("returns undefined (cancel the scan) when the prompt is closed", async () => {
    render(<Harness onReady={exposeAsk} />);

    let outcome: Promise<AiPhotoConsentOutcome>;
    act(() => {
      outcome = ask();
    });
    await screen.findByRole("dialog");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    await waitFor(() => expect(outcome!).resolves.toBeUndefined());
    expect(grantSpy).not.toHaveBeenCalled();
  });
});
