export type AlertCondition = "above" | "below";
export type AlertFrequency = "once" | "daily" | "always";

export interface UserAlert {
  id: string;
  symbol: string;
  condition: AlertCondition;
  targetPrice: number;
  frequency: AlertFrequency;
  active: boolean;
  lastTriggeredAt: string | null;
  createdAt: string;
}

export interface UserNotification {
  id: string;
  type: "price_alert" | "summary" | "system";
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface QueuedAlert extends UserAlert {
  queued: boolean;
}
