import { describe, it, expect } from "vitest";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

import { extractErrorCode, extractErrorMessage } from "./error-code";

describe("extractErrorCode", () => {
  it("returns null when the input isn't a CombinedGraphQLErrors", () => {
    expect(extractErrorCode(new Error("plain"))).toBeNull();
    expect(extractErrorCode(null)).toBeNull();
    expect(extractErrorCode(undefined)).toBeNull();
    expect(extractErrorCode("string error")).toBeNull();
  });

  it("returns the extensions.code from the first error that carries one", () => {
    const combined = new CombinedGraphQLErrors(
      // result shape: { errors: [...] }
      {
        errors: [{ message: "boom", extensions: { code: "DEPOSIT_NOT_PAID" } }],
      },
      [{ message: "boom", extensions: { code: "DEPOSIT_NOT_PAID" } }]
    );
    expect(extractErrorCode(combined)).toBe("DEPOSIT_NOT_PAID");
  });

  it("returns null when no error carries a code", () => {
    const combined = new CombinedGraphQLErrors(
      { errors: [{ message: "boom" }] },
      [{ message: "boom" }]
    );
    expect(extractErrorCode(combined)).toBeNull();
  });

  it("skips errors without a code and returns the first one that has it", () => {
    const combined = new CombinedGraphQLErrors(
      {
        errors: [
          { message: "no code" },
          { message: "boom", extensions: { code: "X" } },
        ],
      },
      [{ message: "no code" }, { message: "boom", extensions: { code: "X" } }]
    );
    expect(extractErrorCode(combined)).toBe("X");
  });
});

describe("extractErrorMessage", () => {
  it("returns the Laravel validation message first when present", () => {
    // What the new-order page actually sees when the backend rejects an
    // External-client phone that can't be normalised to E.164. Without the
    // helper preferring extensions.validation, the page would show the
    // generic top-level "Validation failed" message instead.
    const validation = {
      clientPhone: [
        "Enter the client's phone in full international format (e.g. +233 24 123 4567) so they can claim the order and receive SMS updates.",
      ],
    };
    const combined = new CombinedGraphQLErrors(
      {
        errors: [
          {
            message: "Validation failed for the field [createInternalOrder].",
            extensions: { code: "GRAPHQL_VALIDATION_FAILED", validation },
          },
        ],
      },
      [
        {
          message: "Validation failed for the field [createInternalOrder].",
          extensions: { code: "GRAPHQL_VALIDATION_FAILED", validation },
        },
      ]
    );

    expect(extractErrorMessage(combined)).toContain("international format");
  });

  it("falls back to the first GraphQL error message when no validation map is present", () => {
    const combined = new CombinedGraphQLErrors(
      { errors: [{ message: "Only designers can create internal orders." }] },
      [{ message: "Only designers can create internal orders." }]
    );

    expect(extractErrorMessage(combined)).toBe(
      "Only designers can create internal orders."
    );
  });

  it("strips Apollo's noisy prefixes from a plain Error", () => {
    expect(
      extractErrorMessage(new Error("Network error: Failed to fetch"))
    ).toBe("Failed to fetch");
  });

  it("uses the fallback when nothing useful is on the input", () => {
    expect(extractErrorMessage(null, "custom")).toBe("custom");
    expect(extractErrorMessage(undefined, "custom")).toBe("custom");
    expect(extractErrorMessage(new Error(""), "custom")).toBe("custom");
  });
});
