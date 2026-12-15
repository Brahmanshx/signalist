import { redirect } from "next/navigation";

import { hasUserProfile } from "@/lib/services/user-profile";
import { requireSession } from "@/lib/auth-session";

export default async function DashboardPage() {
  const session = await requireSession();

  if (!(await hasUserProfile(session.user.id))) {
    redirect("/onboarding");
  }

  return (
    <section>
      <p className="text-sm font-medium text-accent">Your market workspace</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Welcome, {session.user.name || "investor"}
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Your account and investing preferences are ready. Your market overview
        and watchlist will appear here.
      </p>
    </section>
  );
}
