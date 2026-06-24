import type { InvoiceLead, LaunchPlan, ReminderStep, RevenuePlan, SprintPlan } from "../types/planner.js";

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

export function createLaunchPlan(lead: InvoiceLead): LaunchPlan {
  const cleanLead = sanitizeLead(lead);
  const service = cleanLead.service || "client work";
  const amount = cleanLead.invoiceAmount || 1500;

  return {
    offer: "$19 Invoice Sprint Pack: a custom 3-email collection sequence, payment-date script, and 30-day follow-up tracker for freelancers with overdue invoices.",
    guarantee:
      "If the buyer does not get a payment date or a clear next step after using the sequence for seven days, rewrite the sequence once at no charge.",
    checkoutCallToAction: "Buy the $19 Sprint Pack",
    salesTarget: `Sell 53 packs or recover one $${amount.toLocaleString("en-US")} overdue invoice and convert that proof into pack sales.`,
    outreachAssets: [
      {
        channel: "Cold email",
        title: "Freelancer overdue invoice audit",
        copy: `Subject: quick fix for overdue ${service} invoices\n\nHi, I built a $19 Invoice Sprint Pack for freelancers who need a firm but professional way to follow up on late invoices. If you have one overdue payment, reply with the amount and days overdue and I will send the first follow-up free.`
      },
      {
        channel: "LinkedIn",
        title: "Proof post",
        copy: `A late invoice is not just admin friction. It is cash flow sitting in someone else's inbox. I am testing a $19 Invoice Sprint Pack this month: three follow-ups, one payment-date script, and a tracker. First 10 freelancers can send me an overdue invoice scenario and I will draft the first message free.`
      },
      {
        channel: "Community",
        title: "No-pitch helpful post",
        copy: `If a client is ${cleanLead.daysOverdue || 14}+ days late, do not send "just checking in" again. Ask for the exact payment date, the person responsible, and whether anything blocks payment. I packaged the sequence I use into a $19 sprint for freelancers who want the wording done for them.`
      }
    ],
    launchDays: [
      {
        day: 1,
        theme: "Proof",
        action: "Draft 10 real invoice scenarios and publish two before-and-after follow-up examples.",
        target: "10 proof assets"
      },
      {
        day: 2,
        theme: "Direct sales",
        action: "Send 50 targeted emails to freelancers and agencies with visible client work.",
        target: "50 sends"
      },
      {
        day: 3,
        theme: "Community pull",
        action: "Post the free first-message offer in two freelancer communities and answer every reply.",
        target: "20 conversations"
      },
      {
        day: 7,
        theme: "Conversion",
        action: "Turn replies into paid pack orders using the $19 checkout call to action.",
        target: "10 sales"
      },
      {
        day: 14,
        theme: "Proof loop",
        action: "Collect outcomes, rewrite the strongest example into a public case note, and resend to non-buyers.",
        target: "25 follow-ups"
      },
      {
        day: 30,
        theme: "Revenue close",
        action: "Offer a same-day custom sequence upgrade to every warm lead still carrying an unpaid invoice.",
        target: "$1000 collected"
      }
    ]
  };
}

export function createSprintPlan(lead: InvoiceLead): SprintPlan {
  const cleanLead = sanitizeLead(lead);

  return {
    lead: cleanLead,
    reminders: createReminders(cleanLead),
    revenuePlan: createRevenuePlan(),
    launchPlan: createLaunchPlan(cleanLead)
  };
}
