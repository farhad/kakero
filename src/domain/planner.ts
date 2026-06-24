import type { InvoiceLead, ReminderStep, RevenuePlan, SprintPlan } from "../types/planner.js";

const price = 19;
const targetRevenue = 1000;
const budget = 50;

export function sanitizeLead(lead: InvoiceLead): InvoiceLead {
  return {
    clientName: lead.clientName.trim(),
    invoiceAmount: Math.max(0, Math.round(lead.invoiceAmount)),
    daysOverdue: Math.max(0, Math.round(lead.daysOverdue)),
    service: lead.service.trim()
  };
}

export function createReminders(lead: InvoiceLead): ReminderStep[] {
  const cleanLead = sanitizeLead(lead);
  const client = cleanLead.clientName || "your client";
  const service = cleanLead.service || "the completed work";
  const amount = cleanLead.invoiceAmount.toLocaleString("en-US");
  const overdue = cleanLead.daysOverdue;

  return [
    {
      day: 0,
      tone: "friendly",
      subject: `Quick check on invoice for ${service}`,
      body: `Hi ${client}, I wanted to check whether the $${amount} invoice for ${service} is already in your payment queue. It looks like it is ${overdue} days overdue. Could you send the expected payment date today?`
    },
    {
      day: 2,
      tone: "firm",
      subject: `Payment date needed for overdue invoice`,
      body: `Hi ${client}, I still need a payment date for the $${amount} invoice. Please confirm the date by end of day so I can keep the account current and avoid pausing future work.`
    },
    {
      day: 5,
      tone: "final",
      subject: `Final notice before escalation`,
      body: `Hi ${client}, this is the final follow-up before I escalate the unpaid $${amount} invoice for ${service}. Please pay today or reply with a specific payment date and point of contact.`
    }
  ];
}

export function createRevenuePlan(): RevenuePlan {
  const customersNeeded = Math.ceil(targetRevenue / price);

  return {
    price,
    targetRevenue,
    customersNeeded,
    budget,
    budgetUses: [
      "$15 domain",
      "$20 freelancer directory export or lead list",
      "$15 email verification credits"
    ],
    dailyActions: [
      "Find 35 freelancers or small agencies with visible client work",
      "Send 25 direct emails offering one free overdue-invoice sequence",
      "Post one proof-oriented example in two freelancer communities",
      "Follow up with every reply inside 12 hours",
      "Convert recovered or active users into a $19 one-time Sprint Pack"
    ],
    positioning:
      "A $19 overdue-invoice follow-up pack that helps freelancers recover one late payment faster without sounding desperate."
  };
}

export function createSprintPlan(lead: InvoiceLead): SprintPlan {
  const cleanLead = sanitizeLead(lead);

  return {
    lead: cleanLead,
    reminders: createReminders(cleanLead),
    revenuePlan: createRevenuePlan()
  };
}
