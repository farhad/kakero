import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { createSprintPlan } from "../src/domain/planner.js";

const leadSchema = z.object({
  clientName: z.string().max(80).default(""),
  invoiceAmount: z.coerce.number().min(0).max(1000000),
  daysOverdue: z.coerce.number().min(0).max(3650),
  service: z.string().max(120).default("")
});

export function createApp(options: { staticPath?: string } = {}) {
  const app = express();
  app.use(express.json());

  app.get("/api/health", (_request, response) => {
    response.json({ ok: true });
  });

  app.post("/api/sprint-plan", (request, response) => {
    const result = leadSchema.safeParse(request.body);

    if (!result.success) {
      response.status(400).json({ error: "Invalid invoice details" });
      return;
    }

    response.json(createSprintPlan(result.data));
  });

  const dirname = path.dirname(fileURLToPath(import.meta.url));
  const staticPath = options.staticPath ?? path.resolve(dirname, "../../dist");
  app.use(express.static(staticPath));
  app.get(/^(?!\/api).*/, (_request, response) => {
    const indexPath = path.join(staticPath, "index.html");

    if (!fs.existsSync(indexPath)) {
      response.status(404).send("Frontend build not found");
      return;
    }

    response.sendFile(indexPath);
  });

  return app;
}
