import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const useConsentSpy = vi.fn();

vi.mock("@/lib/consent/use-consent", () => ({
  useConsent: () => useConsentSpy(),
}));

// The real beacons hit Vercel + need the production env. Stub them so
// the test asserts only the consent gate, not the SDKs themselves.
vi.mock("@vercel/analytics/next", () => ({
  Analytics: () => <div data-testid="vercel-analytics" />,
}));
vi.mock("@vercel/speed-insights/next", () => ({
  SpeedInsights: () => <div data-testid="vercel-speed-insights" />,
}));

import { VercelAnalytics } from "../vercel-analytics";

beforeEach(() => {
  useConsentSpy.mockReset();
});

describe("VercelAnalytics", () => {
  it("renders nothing until analytics consent is granted", () => {
    useConsentSpy.mockReturnValue({ hasDecided: false, analytics: false });
    const { container } = render(<VercelAnalytics />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when the user declined analytics", () => {
    useConsentSpy.mockReturnValue({ hasDecided: true, analytics: false });
    const { container } = render(<VercelAnalytics />);
    expect(container).toBeEmptyDOMElement();
  });

  it("mounts both beacons once analytics consent is granted", () => {
    useConsentSpy.mockReturnValue({ hasDecided: true, analytics: true });
    render(<VercelAnalytics />);
    expect(screen.getByTestId("vercel-analytics")).toBeInTheDocument();
    expect(screen.getByTestId("vercel-speed-insights")).toBeInTheDocument();
  });
});
