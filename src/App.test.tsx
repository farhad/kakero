import { render, screen, waitFor } from "@testing-library/react";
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
    expect(screen.getByText(/53/)).toBeInTheDocument();
  });

  it("given generated reminders when the user copies one then the button confirms the action", async () => {
    render(<App />);

    await userEvent.click(screen.getAllByRole("button", { name: /^copy$/i })[0]);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining("Quick check on invoice"));
    expect(screen.getByRole("button", { name: /copied/i })).toBeInTheDocument();
  });
});
