import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { explainStock, generateDailySummary } from "@/lib/services/ai";

const mockedFetch = vi.fn();

const stockInsight = {
  summary: "The company reported revenue growth in its latest filing.",
  risks: ["Competition may pressure margins."],
  catalysts: ["The company announced a new product launch."],
};

function geminiResponse(text: string): Response {
  return Response.json({
    candidates: [{ content: { parts: [{ text }] } }],
  });
}

describe("AI service", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-api-key");
    vi.stubGlobal("fetch", mockedFetch);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    mockedFetch.mockReset();
  });

  it("validates and returns structured stock insight from Gemini", async () => {
    mockedFetch.mockResolvedValueOnce(geminiResponse(JSON.stringify(stockInsight)));

    await expect(
      explainStock({
        symbol: "ACME",
        company: "Acme Corp",
        industry: "Technology",
        currency: "USD",
        currentPrice: 42,
        dailyChangePercent: 1.5,
        news: [],
      }),
    ).resolves.toEqual(stockInsight);

    expect(mockedFetch).toHaveBeenCalledOnce();
    const request = mockedFetch.mock.calls[0]?.[1] as RequestInit;
    expect(request.headers).toMatchObject({ "x-goog-api-key": "test-api-key" });
    expect(JSON.parse(String(request.body)).contents[0].parts[0].text).toContain(
      "ACME",
    );
  });

  it("rejects malformed or incomplete stock insight output", async () => {
    mockedFetch.mockResolvedValueOnce(
      geminiResponse('{"summary":"Unsupported output"}'),
    );

    await expect(
      explainStock({
        symbol: "ACME",
        company: "Acme Corp",
        industry: null,
        currency: null,
        currentPrice: null,
        dailyChangePercent: null,
        news: [],
      }),
    ).rejects.toThrow();
  });

  it("uses the supplied profile and watchlist data for daily summaries", async () => {
    mockedFetch.mockResolvedValueOnce(
      geminiResponse("Your watchlist had no major news today."),
    );

    await expect(
      generateDailySummary({
        date: "2026-12-16",
        country: "Canada",
        investmentGoals: ["retirement"],
        riskTolerance: "moderate",
        preferredIndustry: "technology",
        watchlist: [
          {
            symbol: "ACME",
            company: "Acme Corp",
            news: [],
          },
        ],
      }),
    ).resolves.toContain("no major news");

    const request = mockedFetch.mock.calls[0]?.[1] as RequestInit;
    const prompt = JSON.parse(String(request.body)).contents[0].parts[0].text;
    expect(prompt).toContain("moderate");
    expect(prompt).toContain("retirement");
    expect(prompt).toContain("ACME");
  });
});
