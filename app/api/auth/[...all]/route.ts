import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/lib/auth";
import {
  signInSchema,
  signUpCredentialsSchema,
} from "@/lib/validators/auth";

async function getHandlers() {
  return toNextJsHandler(await getAuth());
}

async function validateBody(
  request: Request,
  schema: typeof signInSchema | typeof signUpCredentialsSchema,
): Promise<Response | null> {
  let body: unknown;

  try {
    body = await request.clone().json();
  } catch {
    return Response.json(
      { code: "INVALID_INPUT", message: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    return Response.json(
      {
        code: "INVALID_INPUT",
        message:
          result.error.issues[0]?.message ?? "The authentication input is invalid.",
      },
      { status: 400 },
    );
  }

  return null;
}

export async function GET(request: Request) {
  return (await getHandlers()).GET(request);
}

export async function POST(request: Request) {
  const pathname = new URL(request.url).pathname;
  if (pathname.endsWith("/sign-up/email")) {
    const invalidBody = await validateBody(request, signUpCredentialsSchema);
    if (invalidBody) {
      return invalidBody;
    }
  } else if (pathname.endsWith("/sign-in/email")) {
    const invalidBody = await validateBody(request, signInSchema);
    if (invalidBody) {
      return invalidBody;
    }
  }

  return (await getHandlers()).POST(request);
}

export async function PATCH(request: Request) {
  return (await getHandlers()).PATCH(request);
}

export async function PUT(request: Request) {
  return (await getHandlers()).PUT(request);
}

export async function DELETE(request: Request) {
  return (await getHandlers()).DELETE(request);
}
