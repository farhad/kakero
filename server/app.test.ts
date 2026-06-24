import request from "supertest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

describe("createApp", () => {
  it("given valid invoice details when requesting a sprint plan then it returns reminders and revenue math", async () => {
    const response = await request(createApp()).post("/api/sprint-plan").send({
      clientName: "Northstar Studio",
      invoiceAmount: 1400,
      daysOverdue: 18,
      service: "brand identity"
    });

    expect(response.status).toBe(200);
    expect(response.body.reminders).toHaveLength(3);
    expect(response.body.revenuePlan.customersNeeded).toBe(53);
    expect(response.body.reminders[0].body).toContain("$1,400");
  });

  it("given invalid invoice details when requesting a sprint plan then it rejects the payload", async () => {
    const response = await request(createApp()).post("/api/sprint-plan").send({
      clientName: "Northstar Studio",
      invoiceAmount: -1,
      daysOverdue: 18,
      service: "brand identity"
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid invoice details");
  });

  it("given a browser request when serving the app then it returns the frontend shell", async () => {
    const staticPath = fs.mkdtempSync(path.join(os.tmpdir(), "invoice-sprint-"));
    fs.writeFileSync(path.join(staticPath, "index.html"), "<html><title>Invoice Sprint</title></html>");
    const response = await request(createApp({ staticPath })).get("/");

    expect(response.status).toBe(200);
    expect(response.text).toContain("Invoice Sprint");
  });
});
