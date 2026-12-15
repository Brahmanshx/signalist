import "server-only";

import { z } from "zod";

import { getEnv } from "@/lib/env";

const geminiResponseSchema = z.object({
  candidates: z.array(
    z.object({
      content: z.object({
        parts: z.array(z.object({ text: z.string().optional() })),
      }),
    }),
  ),
});

export async function generateWelcomeEmailBody(): Promise<string> {
  const { GEMINI_API_KEY } = getEnv();
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is required to generate welcome email content");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: [
                    "Write a concise, friendly welcome message for a new Signalist user.",
                    "Signalist helps people track stocks, follow watchlists, and understand market news.",
                    "Encourage the user to build a watchlist and explore the dashboard.",
                    "Do not give investment advice, recommend securities, or promise returns.",
                    "Return plain text only, with no subject line, greeting, markdown, or HTML.",
                    "Keep it to 2 or 3 short sentences.",
                  ].join(" "),
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 180,
          },
        }),
        cache: "no-store",
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      const details = (await response.text()).slice(0, 500);
      throw new Error(
        `Gemini welcome-content request failed (${response.status}): ${details}`,
      );
    }

    const result = geminiResponseSchema.parse(await response.json());
    const body = result.candidates[0]?.content.parts
      .map((part) => part.text ?? "")
      .join("")
      .trim();

    if (!body) {
      throw new Error("Gemini returned empty welcome email content");
    }
    if (body.length > 2000) {
      throw new Error("Gemini welcome email content exceeded the 2000 character limit");
    }

    return body;
  } finally {
    clearTimeout(timeout);
  }
}
