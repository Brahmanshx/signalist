"use client";

import { useState } from "react";

import {
  deletePriceAlertAction,
  markNotificationReadAction,
} from "@/app/actions/alerts";
import { AlertCreateForm } from "@/components/alerts/alert-create-form";
import type {
  QueuedAlert,
  UserAlert,
  UserNotification,
} from "@/types/alert";

interface AlertManagerProps {
  initialAlerts: UserAlert[];
  initialNotifications: UserNotification[];
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(price);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function AlertManager({
  initialAlerts,
  initialNotifications,
}: AlertManagerProps) {
  const [alerts, setAlerts] = useState<QueuedAlert[]>(
    initialAlerts.map((alert) => ({ ...alert, queued: false })),
  );
  const [notifications, setNotifications] = useState(initialNotifications);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  function addQueuedAlert(alert: QueuedAlert) {
    setAlerts((current) => [alert, ...current]);
  }

  async function removeAlert(alert: QueuedAlert) {
    if (alert.queued || pendingId) {
      return;
    }
    setPendingId(alert.id);
    setMessage(null);
    try {
      const result = await deletePriceAlertAction(alert.id);
      if (!result.success) {
        setMessage(result.message);
        return;
      }
      setAlerts((current) => current.filter((entry) => entry.id !== alert.id));
    } catch {
      setMessage("The alert could not be removed. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  async function markRead(notification: UserNotification) {
    if (notification.read || pendingId) {
      return;
    }
    setPendingId(notification.id);
    setMessage(null);
    try {
      const result = await markNotificationReadAction(notification.id);
      if (!result.success) {
        setMessage(result.message);
        return;
      }
      setNotifications((current) =>
        current.map((entry) =>
          entry.id === notification.id ? { ...entry, read: true } : entry,
        ),
      );
    } catch {
      setMessage("The notification could not be updated. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="create-alert-heading" className="space-y-3">
        <h2 className="text-xl font-semibold" id="create-alert-heading">
          Create an alert
        </h2>
        <AlertCreateForm onCreated={addQueuedAlert} />
      </section>

      <section aria-labelledby="active-alerts-heading" className="space-y-3">
        <div>
          <h2 className="text-xl font-semibold" id="active-alerts-heading">
            Your price alerts
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Alerts are checked hourly on weekdays during US market hours.
          </p>
        </div>
        {alerts.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface px-5 py-8 text-sm text-muted-foreground">
            No alerts yet. Create one to be notified when a stock reaches your
            target.
          </p>
        ) : (
          <ul className="space-y-3">
            {alerts.map((alert) => (
              <li
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
                key={alert.id}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{alert.symbol}</span>
                    <span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs text-muted-foreground">
                      {alert.queued
                        ? "Queued"
                        : alert.active
                          ? alert.frequency
                          : "Triggered"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {alert.condition === "above" ? "At or above" : "At or below"}{" "}
                    <span className="font-mono text-foreground">
                      {formatPrice(alert.targetPrice)}
                    </span>
                    {" · "}Created {formatDate(alert.createdAt)}
                  </p>
                </div>
                {alert.queued ? (
                  <span className="text-xs text-muted-foreground">
                    Registering…
                  </span>
                ) : (
                  <button
                    className="rounded-md border border-border px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-negative hover:text-negative disabled:opacity-50"
                    disabled={pendingId === alert.id}
                    onClick={() => void removeAlert(alert)}
                    type="button"
                  >
                    {pendingId === alert.id ? "Removing…" : "Remove"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="notifications-heading" className="space-y-3">
        <div>
          <h2 className="text-xl font-semibold" id="notifications-heading">
            In-app notifications
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Recent alert activity for your account.
          </p>
        </div>
        {notifications.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface px-5 py-8 text-sm text-muted-foreground">
            Notifications will appear here when an alert is triggered.
          </p>
        ) : (
          <ul className="space-y-3">
            {notifications.map((notification) => (
              <li
                className={`rounded-xl border border-border p-4 ${notification.read ? "bg-background" : "bg-surface"}`}
                key={notification.id}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row">
                  <div>
                    <h3 className="font-medium">{notification.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {notification.body}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {formatDate(notification.createdAt)}
                    </p>
                  </div>
                  {!notification.read && (
                    <button
                      className="self-start rounded-md border border-border px-3 py-2 text-sm text-muted-foreground hover:text-foreground disabled:opacity-50"
                      disabled={pendingId === notification.id}
                      onClick={() => void markRead(notification)}
                      type="button"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {message && (
        <p className="text-sm text-negative" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
