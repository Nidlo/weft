import "@testing-library/jest-dom/vitest";

// motion/framer-motion `useInView` calls IntersectionObserver, which jsdom
// does not implement. Stub it so animation primitives can render in tests.
class MockIntersectionObserver {
  root = null;
  rootMargin = "";
  thresholds: number[] = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

if (typeof globalThis.IntersectionObserver === "undefined") {
  (
    globalThis as unknown as { IntersectionObserver: unknown }
  ).IntersectionObserver = MockIntersectionObserver;
}

// motion uses ResizeObserver for layout animations; same gap in jsdom.
class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === "undefined") {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
    MockResizeObserver;
}

// jsdom has no requestIdleCallback; browsers do. Components defer non-critical
// work (e.g. the cookie banner mount) through it. Run the callback synchronously
// so that deferred UI is present after render() in tests, mirroring a browser
// where the idle callback fires once the main thread settles.
if (typeof globalThis.requestIdleCallback === "undefined") {
  (
    globalThis as unknown as { requestIdleCallback: unknown }
  ).requestIdleCallback = (cb: (deadline: IdleDeadline) => void): number => {
    cb({ didTimeout: false, timeRemaining: () => 50 } as IdleDeadline);
    return 0;
  };
  (
    globalThis as unknown as { cancelIdleCallback: unknown }
  ).cancelIdleCallback = () => {};
}
