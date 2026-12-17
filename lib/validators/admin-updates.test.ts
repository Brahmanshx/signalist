import { describe, expect, it } from "vitest";

import { onboardingSchema } from "@/lib/validators/auth";
import { publishAdminUpdateSchema } from "@/lib/validators/admin-updates";
import { UserProfile } from "@/models/user-profile";

describe("admin email updates", () => {
  it("defaults product-update email consent to off during onboarding", () => {
    expect(
      onboardingSchema.parse({
        country: "United States",
        investmentGoals: ["long_term_growth"],
        riskTolerance: "moderate",
        preferredIndustry: "technology",
      }).adminUpdates,
    ).toBe(false);

    const profile = new UserProfile({
      userId: "test-user",
      country: "United States",
      investmentGoals: ["long_term_growth"],
      riskTolerance: "moderate",
      preferredIndustry: "technology",
    });
    expect(profile.emailPreferences.adminUpdates).toBe(false);
  });

  it("requires explicit confirmation before an admin broadcast", () => {
    const announcement = {
      title: "Signalist release",
      body: "We have added new market tools to your workspace.",
    };

    expect(publishAdminUpdateSchema.safeParse(announcement).success).toBe(false);
    expect(
      publishAdminUpdateSchema.safeParse({
        ...announcement,
        confirmBroadcast: true,
      }).success,
    ).toBe(true);
  });
});
