export type ReminderTone = "firm" | "friendly" | "final";

export interface InvoiceLead {
  clientName: string;
  invoiceAmount: number;
  daysOverdue: number;
  service: string;
}

export interface ReminderStep {
  day: number;
  tone: ReminderTone;
  subject: string;
  body: string;
}

export interface RevenuePlan {
  price: number;
  targetRevenue: number;
  customersNeeded: number;
  budget: number;
  budgetUses: string[];
  dailyActions: string[];
  positioning: string;
}

export interface OutreachAsset {
  channel: string;
  title: string;
  copy: string;
}

export interface LaunchDay {
  day: number;
  theme: string;
  action: string;
  target: string;
}

export interface LaunchPlan {
  offer: string;
  guarantee: string;
  checkoutCallToAction: string;
  salesTarget: string;
  outreachAssets: OutreachAsset[];
  launchDays: LaunchDay[];
}

export interface SprintPlan {
  lead: InvoiceLead;
  reminders: ReminderStep[];
  revenuePlan: RevenuePlan;
  launchPlan: LaunchPlan;
}
