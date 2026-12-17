import { z } from "zod";

export const INVESTMENT_GOALS = [
  "long_term_growth",
  "retirement",
  "income",
  "capital_preservation",
  "learning",
] as const;

export const INVESTMENT_GOAL_LABELS: Record<
  (typeof INVESTMENT_GOALS)[number],
  string
> = {
  long_term_growth: "Long-term growth",
  retirement: "Retirement",
  income: "Income generation",
  capital_preservation: "Capital preservation",
  learning: "Learning about investing",
};

export const PREFERRED_INDUSTRIES = [
  "technology",
  "healthcare",
  "financials",
  "consumer",
  "energy",
  "industrials",
  "communications",
  "real_estate",
  "materials",
  "utilities",
  "other",
] as const;

export const PREFERRED_INDUSTRY_LABELS: Record<
  (typeof PREFERRED_INDUSTRIES)[number],
  string
> = {
  technology: "Technology",
  healthcare: "Healthcare",
  financials: "Financials",
  consumer: "Consumer",
  energy: "Energy",
  industrials: "Industrials",
  communications: "Communications",
  real_estate: "Real estate",
  materials: "Materials",
  utilities: "Utilities",
  other: "Other",
};

export const onboardingSchema = z.object({
  country: z.string().trim().min(2, "Enter your country").max(100),
  investmentGoals: z
    .array(z.enum(INVESTMENT_GOALS))
    .min(1, "Choose at least one investment goal")
    .max(5),
  riskTolerance: z.enum(["low", "moderate", "high"], {
    error: "Choose your risk tolerance",
  }),
  preferredIndustry: z.enum(PREFERRED_INDUSTRIES, {
    error: "Choose a preferred industry",
  }),
  adminUpdates: z.boolean().default(false),
});

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const signUpCredentialsSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email address").max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const signUpSchema = onboardingSchema.extend({
  ...signUpCredentialsSchema.shape,
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type OnboardingFormInput = z.input<typeof onboardingSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignUpFormInput = z.input<typeof signUpSchema>;
