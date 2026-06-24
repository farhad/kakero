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

export interface SprintPlan {
  lead: InvoiceLead;
  reminders: ReminderStep[];
  revenuePlan: RevenuePlan;
}
