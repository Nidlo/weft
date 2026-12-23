import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const captured: { tree: unknown; options: unknown } = {
  tree: null,
  options: null,
};

vi.mock("next/og", () => ({
  ImageResponse: class {
    constructor(tree: unknown, options: unknown) {
      captured.tree = tree;
      captured.options = options;
    }
  },
}));

vi.mock("@/lib/og/brand", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/og/brand")>()),
  loadDisplayFont: async () => [],
}));

import OgImage from "../opengraph-image";
import { OG_COLORS } from "@/lib/og/brand";

function render(slug: string) {
  return OgImage({ params: Promise.resolve({ slug }) });
}

describe("designer opengraph-image", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.test/graphql");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        json: async () => ({
          data: {
            designer: {
              fullName: "Ama Mensah",
              city: "Accra",
              designerProfile: {
                displayName: "Ama House",
                specializations: ["kaba-and-slit"],
                portfolioImages: [],
                ratingAvg: 4.8,
                totalReviews: 12,
              },
            },
          },
        }),
      }))
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("paints the card in Nidlo ink with a copper star and the name in Maven Pro", async () => {
    await render("ama-house");
    const json = JSON.stringify(captured.tree);
    expect(json).toContain("Ama House");
    expect(json).toContain(`"backgroundColor":"${OG_COLORS.ink}"`);
    expect(json).toContain(`"color":"${OG_COLORS.copper}"`);
    expect(json).toContain('"fontFamily":"Maven Pro"');
    expect(json).not.toMatch(/#0b0b0c|#ffc94d/i);
  });

  it("falls back to a generic name for an invalid slug without calling the API", async () => {
    await render("Not A Slug!");
    expect(JSON.stringify(captured.tree)).toContain("Nidlo Designer");
    expect(fetch).not.toHaveBeenCalled();
  });
});
