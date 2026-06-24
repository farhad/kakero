import { describe, expect, it } from "vitest";
import { createSprintPlan, sanitizeLead } from "./planner";

describe("planner", () => {
  it("given messy invoice input when sanitizing then it trims text and normalizes numbers", () => {
    expect(
      sanitizeLead({
        clientName: "  Acme  ",
        invoiceAmount: 1250.4,
        daysOverdue: 9.6,
        service: "  landing page  "
      })
    ).toEqual({
      clientName: "Acme",
      invoiceAmount: 1250,
      daysOverdue: 10,
      service: "landing page"
    });
  });

  it("given a lead when creating a sprint plan then it includes the customer count needed for one thousand dollars", () => {
    const plan = createSprintPlan({
      clientName: "Acme",
      invoiceAmount: 1250,
      daysOverdue: 10,
      service: "landing page"
    });

    expect(plan.revenuePlan.customersNeeded).toBe(53);
    expect(plan.reminders).toHaveLength(3);
  });

  it("given a lead when creating a sprint plan then it includes launch assets for selling the offer", () => {
    const plan = createSprintPlan({
      clientName: "Acme",
      invoiceAmount: 1250,
      daysOverdue: 10,
      service: "landing page"
    });

    expect(plan.launchPlan.outreachAssets).toHaveLength(3);
    expect(plan.launchPlan.launchDays[0].target).toBe("10 proof assets");
    expect(plan.launchPlan.salesTarget).toContain("$1,250");
  });
});
