import { describe, expect, it } from "vitest";

import { isMarketOpenAt } from "@/lib/services/alerts";

describe("market-hours alert schedule", () => {
  it("uses Eastern market hours across standard and daylight time", () => {
    expect(isMarketOpenAt(new Date("2025-01-06T15:00:00.000Z"))).toBe(true);
    expect(isMarketOpenAt(new Date("2025-07-07T14:00:00.000Z"))).toBe(true);
  });

  it("skips before hourly market checks, after hours, and weekends", () => {
    expect(isMarketOpenAt(new Date("2025-01-06T14:00:00.000Z"))).toBe(false);
    expect(isMarketOpenAt(new Date("2025-01-06T21:00:00.000Z"))).toBe(false);
    expect(isMarketOpenAt(new Date("2025-01-04T15:00:00.000Z"))).toBe(false);
  });
});
