import { describe, it, expect, vi, beforeEach } from "vitest";

const { echoOptions } = vi.hoisted(() => ({
  echoOptions: { value: null as null | Record<string, unknown> },
}));

vi.mock("laravel-echo", () => ({
  default: class {
    constructor(options: Record<string, unknown>) {
      echoOptions.value = options;
    }
    disconnect() {}
  },
}));
vi.mock("pusher-js", () => ({ default: class {} }));
vi.mock("@/lib/graphql/csrf", () => ({
  ensureCsrfCookie: () => Promise.resolve(),
  readXsrfCookie: () => "xsrf-123",
}));

import { disconnectEcho, getEcho } from "./echo";
import { useAuthStore } from "@/lib/stores/auth";

type Authorize = (
  socketId: string,
  callback: (error: Error | null, data: unknown) => void
) => void;

function authorizeFor(channelName: string): Authorize {
  const authorizer = echoOptions.value?.authorizer as (channel: {
    name: string;
  }) => { authorize: Authorize };
  return authorizer({ name: channelName }).authorize;
}

function authorize(): Promise<{ error: Error | null; data: unknown }> {
  return new Promise((resolve) =>
    authorizeFor("private-user.u1")("1.2", (error, data) =>
      resolve({ error, data })
    )
  );
}

beforeEach(() => {
  disconnectEcho();
  useAuthStore.setState({ isAuthenticated: true });
  getEcho();
});

describe("Echo channel authorizer", () => {
  it("sends the session's XSRF token and returns the signature", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ auth: "key:sig" }),
    });
    vi.stubGlobal("fetch", fetchSpy);

    const { error, data } = await authorize();

    expect(error).toBeNull();
    expect(data).toEqual({ auth: "key:sig" });
    const init = fetchSpy.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)["X-XSRF-TOKEN"]).toBe(
      "xsrf-123"
    );
    expect(init.credentials).toBe("include");
  });

  it("reports a refused auth as an error instead of passing the body on", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: () => Promise.resolve({ message: "Forbidden" }),
      })
    );

    const { error, data } = await authorize();

    expect(error?.message).toContain("403");
    expect(data).toBeNull();
  });
});
