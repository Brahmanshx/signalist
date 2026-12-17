import "server-only";

import { z } from "zod";

const optionalText = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().trim().min(1).optional(),
);

const optionalHttpUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z
    .string()
    .url()
    .refine((value) => value.startsWith("http://") || value.startsWith("https://"), {
      message: "Must use http or https",
    })
    .optional(),
);

const serverEnvSchema = z
  .object({
    MONGODB_URI: optionalText.refine(
      (value) =>
        value === undefined ||
        value.startsWith("mongodb://") ||
        value.startsWith("mongodb+srv://"),
      { message: "Must be a mongodb:// or mongodb+srv:// connection string" },
    ),
    BETTER_AUTH_SECRET: optionalText.refine(
      (value) => value === undefined || value.length >= 32,
      { message: "Must contain at least 32 characters" },
    ),
    BETTER_AUTH_URL: optionalHttpUrl,
    GOOGLE_CLIENT_ID: optionalText,
    GOOGLE_CLIENT_SECRET: optionalText,
    FINNHUB_API_KEY: optionalText,
    GEMINI_API_KEY: optionalText,
    INNGEST_DEV: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.enum(["1"]).optional(),
    ),
    INNGEST_EVENT_KEY: optionalText,
    INNGEST_SIGNING_KEY: optionalText,
    SMTP_HOST: optionalText,
    SMTP_PORT: z.preprocess(
      (value) => (value === "" || value === undefined ? undefined : value),
      z.coerce.number().int().min(1).max(65535).optional(),
    ),
    SMTP_USER: optionalText,
    SMTP_PASSWORD: optionalText,
    SMTP_FROM: optionalText,
    ADMIN_USER_IDS: optionalText.refine(
      (value) =>
        value === undefined ||
        value.split(",").every((userId) => userId.trim().length > 0),
      { message: "Must be a comma-separated list of user IDs" },
    ),
    NEXT_PUBLIC_APP_URL: optionalHttpUrl,
  })
  .superRefine((env, context) => {
    const requireTogether = (keys: string[]) => {
      const configured = keys.filter(
        (key) => env[key as keyof typeof env] !== undefined,
      );
      if (configured.length > 0 && configured.length < keys.length) {
        const missing = keys.filter(
          (key) => env[key as keyof typeof env] === undefined,
        );
        context.addIssue({
          code: "custom",
          message: `Configure these together; missing: ${missing.join(", ")}`,
          path: [keys[0]],
        });
      }
    };

    requireTogether(["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]);
    requireTogether(["INNGEST_EVENT_KEY", "INNGEST_SIGNING_KEY"]);
    requireTogether(["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM"]);
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getEnv(): ServerEnv {
  const result = serverEnvSchema.safeParse(process.env);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join(".") || "environment"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  return result.data;
}

export function isAdminUserIdAllowed(userId: string): boolean {
  const allowedUserIds = getEnv().ADMIN_USER_IDS;
  if (!allowedUserIds) {
    return false;
  }

  const normalizedUserId = userId.trim();
  return allowedUserIds
    .split(",")
    .some((allowedUserId) => allowedUserId.trim() === normalizedUserId);
}
