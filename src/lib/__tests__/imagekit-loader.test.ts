import { describe, it, expect } from "vitest";
import imagekitLoader from "../imagekit-loader";

describe("imagekitLoader", () => {
  it("applies tr:w-<width>,q-<quality> to a plain ImageKit URL", () => {
    const out = imagekitLoader({
      src: "https://ik.imagekit.io/snad/portfolio/abc.jpg",
      width: 640,
      quality: 80,
    });
    expect(out).toBe(
      "https://ik.imagekit.io/snad/tr:w-640,q-80/portfolio/abc.jpg"
    );
  });

  it("defaults quality to 75 when omitted", () => {
    const out = imagekitLoader({
      src: "https://ik.imagekit.io/snad/avatars/u1.jpg",
      width: 256,
    });
    expect(out).toBe(
      "https://ik.imagekit.io/snad/tr:w-256,q-75/avatars/u1.jpg"
    );
  });

  it("strips an existing /tr:... segment so transforms don't chain", () => {
    const out = imagekitLoader({
      src: "https://ik.imagekit.io/snad/tr:w-300,h-300,c-maintain_ratio,fo-auto/portfolio/abc.jpg",
      width: 1024,
      quality: 90,
    });
    // The baked-in 300px thumbnail transform is gone; the loader's responsive
    // width wins because Next chose it for the actual breakpoint.
    expect(out).toBe(
      "https://ik.imagekit.io/snad/tr:w-1024,q-90/portfolio/abc.jpg"
    );
  });

  it("passes non-ImageKit URLs through unchanged", () => {
    const src = "/icons/logo.svg";
    expect(imagekitLoader({ src, width: 64 })).toBe(src);

    const remote = "https://example.com/foo.jpg";
    expect(imagekitLoader({ src: remote, width: 64, quality: 80 })).toBe(
      remote
    );
  });

  it("returns the original src when the URL has no path after the host", () => {
    // Edge case: malformed input, defensively returns src unchanged
    // instead of producing a garbage URL.
    const src = "https://ik.imagekit.io";
    expect(imagekitLoader({ src, width: 100 })).toBe(src);
  });
});
