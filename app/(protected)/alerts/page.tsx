import { redirect } from "next/navigation";

import { AlertManager } from "@/components/alerts/alert-manager";
import { requireSession } from "@/lib/auth-session";
import {
  getUserAlerts,
  getUserNotifications,
} from "@/lib/services/alerts";
import { hasUserProfile } from "@/lib/services/user-profile";

export default async function AlertsPage() {
  const session = await requireSession();
  if (!(await hasUserProfile(session.user.id))) {
    redirect("/onboarding");
  }

  const [alerts, notifications] = await Promise.all([
    getUserAlerts(session.user.id),
    getUserNotifications(session.user.id),
  ]);

  return (
    <section className="space-y-8">
      <header>
        <p className="text-sm font-medium text-accent">Stay informed</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Price alerts
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Set a target for a stock and choose how often Signalist should notify
          you when it is reached.
        </p>
      </header>
      <AlertManager
        initialAlerts={alerts}
        initialNotifications={notifications}
      />
    </section>
  );
}
