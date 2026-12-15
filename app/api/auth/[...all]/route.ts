import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/lib/auth";

async function getHandlers() {
  return toNextJsHandler(await getAuth());
}

export async function GET(request: Request) {
  return (await getHandlers()).GET(request);
}

export async function POST(request: Request) {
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
