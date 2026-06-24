import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

const planResponse = {
  lead: {
    clientName: "Cedar Labs",
    invoiceAmount: 2400,
    daysOverdue: 34,
    service: "automation audit"
  },
  reminders: [
    {
      day: 0,
      tone: "friendly",
      subject: "Quick check on invoice for automation audit",
      body: "Hi Cedar Labs, I wanted to check whether the $2,400 invoice for automation audit is already in your payment queue."
    },
    {
      day: 2,
      tone: "firm",
      subject: "Payment date needed for overdue invoice",
      body: "Hi Cedar Labs, I still need a payment date for the $2,400 invoice."
    },
    {
      day: 5,
      tone: "final",
      subject: "Final notice before escalation",
      body: "Hi Cedar Labs, this is the final follow-up before I escalate the unpaid $2,400 invoice."
    }
  ],
  revenuePlan: {
    price: 19,
    targetRevenue: 1000,
    customersNeeded: 53,
    budget: 50,
    budgetUses: ["$15 domain", "$20 freelancer directory export or lead list", "$15 email verification credits"],
    dailyActions: [
      "Find 35 freelancers or small agencies with visible client work",
      "Send 25 direct emails offering one free overdue-invoice sequence",
      "Post one proof-oriented example in two freelancer communities",
      "Follow up with every reply inside 12 hours",
      "Convert recovered or active users into a $19 one-time Sprint Pack"
    ],
    positioning:
      "A $19 overdue-invoice follow-up pack that helps freelancers recover one late payment faster without sounding desperate."
  },
  launchPlan: {
    offer:
      "$19 Invoice Sprint Pack: a custom 3-email collection sequence, payment-date script, and 30-day follow-up tracker for freelancers with overdue invoices.",
    guarantee:
      "If the buyer does not get a payment date or a clear next step after using the sequence for seven days, rewrite the sequence once at no charge.",
    checkoutCallToAction: "Buy the $19 Sprint Pack",
    salesTarget: "Sell 53 packs or recover one $2,400 overdue invoice and convert that proof into pack sales.",
    outreachAssets: [
      {
        channel: "Cold email",
        title: "Freelancer overdue invoice audit",
        copy: "Subject: quick fix for overdue automation audit invoices"
      },
      {
        channel: "LinkedIn",
        title: "Proof post",
        copy: "A late invoice is not just admin friction."
      },
      {
        channel: "Community",
        title: "No-pitch helpful post",
        copy: "If a client is late, do not send just checking in again."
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
      }
    ]
  }
};

describe("App", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => planResponse
      })
    );
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined)
      }
    });
  });

  it("given invoice details when the user generates a sprint then the UI shows API reminders", async () => {
    render(<App />);

    await userEvent.clear(screen.getByLabelText("Client"));
    await userEvent.type(screen.getByLabelText("Client"), "Cedar Labs");
    await userEvent.clear(screen.getByLabelText("Amount"));
    await userEvent.type(screen.getByLabelText("Amount"), "2400");
    await userEvent.clear(screen.getByLabelText("Days overdue"));
    await userEvent.type(screen.getByLabelText("Days overdue"), "34");
    await userEvent.clear(screen.getByLabelText("Work delivered"));
    await userEvent.type(screen.getByLabelText("Work delivered"), "automation audit");
    await userEvent.click(screen.getByRole("button", { name: /generate sprint/i }));

    await waitFor(() => expect(screen.getByText("Quick check on invoice for automation audit")).toBeInTheDocument());
    expect(within(screen.getByLabelText("Revenue model")).getByText("53")).toBeInTheDocument();
  });

  it("given generated launch assets when the user views the workspace then it shows monetization and outreach targets", async () => {
    render(<App />);

    expect(screen.getByText(/Buy the \$19 Sprint Pack/)).toBeInTheDocument();
    expect(screen.getByText("Cold email")).toBeInTheDocument();
    expect(screen.getByText("10 proof assets")).toBeInTheDocument();
  });

  it("given generated reminders when the user copies one then the button confirms the action", async () => {
    render(<App />);

    await userEvent.click(screen.getAllByRole("button", { name: /^copy$/i })[0]);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining("Quick check on invoice"));
    expect(screen.getByRole("button", { name: /copied/i })).toBeInTheDocument();
  });
});
