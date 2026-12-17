import { describe, expect, it } from "vitest";

import {
  FinnhubApiError,
  getFinnhubApiErrorMessage,
} from "@/lib/services/finnhub";

describe("Finnhub error handling", () => {
  it("extracts errors reconstructed across a cache boundary", () => {
    expect(
      getFinnhubApiErrorMessage({
        name: "FinnhubApiError",
        message:
          "Finnhub rejected the configured API key or access to this endpoint.",
      }),
    ).toBe(
      "Finnhub rejected the configured API key or access to this endpoint.",
    );
  });

  it("does not turn unrelated errors into market-data notices", () => {
    expect(getFinnhubApiErrorMessage(new Error("Database unavailable"))).toBe(
      null,
    );
    expect(
      getFinnhubApiErrorMessage(new FinnhubApiError("Rate limited", 429)),
    ).toBe("Rate limited");
  });
});
