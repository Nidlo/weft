import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import { LegalPage, LegalSection, LegalTable } from "./legal-page";

const SECTIONS = [
  { id: "about", title: "About this policy" },
  { id: "rights", title: "Your rights" },
];

function renderPage() {
  return render(
    <LegalPage
      eyebrow="Privacy"
      title="Privacy Policy"
      effectiveDate="13 May 2026"
      intro="How we handle your data."
      sections={SECTIONS}
      footnote="Anchored in Ghanaian law."
    >
      <LegalSection id="about" index={1} title="About this policy">
        <p>Body</p>
      </LegalSection>
      <LegalSection id="rights" index={2} title="Your rights">
        <LegalTable
          tag={{ label: "Essential", variant: "success" }}
          rows={[["Name", "Sign in"]]}
        />
      </LegalSection>
    </LegalPage>
  );
}

describe("LegalPage", () => {
  it("renders the title as the only H1 with the effective date", () => {
    renderPage();
    expect(
      screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)
    ).toEqual(["Privacy Policy"]);
    expect(screen.getByText("Effective 13 May 2026")).toBeInTheDocument();
  });

  it("links each contents entry to the H2 of its section", () => {
    renderPage();
    const nav = screen.getByRole("navigation", { name: /on this page/i });
    for (const section of SECTIONS) {
      const link = within(nav).getByRole("link", {
        name: new RegExp(section.title),
      });
      expect(link).toHaveAttribute("href", `#${section.id}`);
      const heading = screen.getByRole("heading", {
        level: 2,
        name: section.title,
      });
      expect(heading.closest("section")).toHaveAttribute("id", section.id);
    }
  });

  it("captions a table with a design system tag", () => {
    renderPage();
    expect(screen.getByText("Essential")).toHaveAttribute(
      "data-variant",
      "success"
    );
    expect(
      screen.getByRole("columnheader", { name: "Data" })
    ).toBeInTheDocument();
  });
});
