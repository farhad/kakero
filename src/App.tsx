import { ArrowRight, Copy, DollarSign, MailCheck, Target } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { createSprintPlan } from "./domain/planner";
import type { SprintPlan } from "./types/planner";

const initialPlan = createSprintPlan({
  clientName: "Brightline Coffee",
  invoiceAmount: 1850,
  daysOverdue: 21,
  service: "website launch"
});

export function App() {
  const [clientName, setClientName] = useState("Brightline Coffee");
  const [invoiceAmount, setInvoiceAmount] = useState("1850");
  const [daysOverdue, setDaysOverdue] = useState("21");
  const [service, setService] = useState("website launch");
  const [plan, setPlan] = useState<SprintPlan>(initialPlan);
  const [copiedStep, setCopiedStep] = useState<number | null>(null);

  const totalCopy = useMemo(
    () => plan.reminders.map((reminder) => `${reminder.subject}\n\n${reminder.body}`).join("\n\n---\n\n"),
    [plan]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const response = await fetch("/api/sprint-plan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        clientName,
        invoiceAmount: Number(invoiceAmount),
        daysOverdue: Number(daysOverdue),
        service
      })
    });

    if (response.ok) {
      setPlan(await response.json());
    }
  }

  async function copyText(text: string, step: number) {
    await navigator.clipboard.writeText(text);
    setCopiedStep(step);
  }

  return (
    <main className="shell">
      <section className="hero" aria-labelledby="page-title">
        <div className="hero__copy">
          <p className="eyebrow">Invoice Sprint</p>
          <h1 id="page-title">Recover one late invoice, then sell the playbook.</h1>
          <p className="lede">
            Generate a three-touch payment follow-up sequence and a lean 30-day sales plan built around a $19 freelancer offer.
          </p>
          <div className="metrics" aria-label="Revenue model">
            <div>
              <span>${plan.revenuePlan.price}</span>
              <small>price</small>
            </div>
            <div>
              <span>{plan.revenuePlan.customersNeeded}</span>
              <small>customers</small>
            </div>
            <div>
              <span>${plan.revenuePlan.budget}</span>
              <small>budget</small>
            </div>
          </div>
        </div>
        <form className="planner" onSubmit={handleSubmit} aria-label="Invoice planner">
          <label>
            Client
            <input value={clientName} onChange={(event) => setClientName(event.target.value)} />
          </label>
          <label>
            Amount
            <input
              inputMode="numeric"
              value={invoiceAmount}
              onChange={(event) => setInvoiceAmount(event.target.value)}
            />
          </label>
          <label>
            Days overdue
            <input inputMode="numeric" value={daysOverdue} onChange={(event) => setDaysOverdue(event.target.value)} />
          </label>
          <label>
            Work delivered
            <input value={service} onChange={(event) => setService(event.target.value)} />
          </label>
          <button type="submit">
            Generate sprint
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
      </section>

      <section className="grid" aria-label="Generated sprint">
        <div className="panel">
          <div className="panel__heading">
            <MailCheck size={22} aria-hidden="true" />
            <h2>Payment sequence</h2>
          </div>
          <div className="reminders">
            {plan.reminders.map((reminder, index) => (
              <article className="reminder" key={reminder.tone}>
                <div className="reminder__meta">
                  <span>Day {reminder.day}</span>
                  <strong>{reminder.tone}</strong>
                </div>
                <h3>{reminder.subject}</h3>
                <p>{reminder.body}</p>
                <button type="button" onClick={() => copyText(`${reminder.subject}\n\n${reminder.body}`, index)}>
                  <Copy size={16} aria-hidden="true" />
                  {copiedStep === index ? "Copied" : "Copy"}
                </button>
              </article>
            ))}
          </div>
        </div>

        <aside className="panel panel--dark">
          <div className="panel__heading">
            <Target size={22} aria-hidden="true" />
            <h2>30-day route</h2>
          </div>
          <p className="positioning">{plan.revenuePlan.positioning}</p>
          <div className="budget">
            {plan.revenuePlan.budgetUses.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          <ol>
            {plan.revenuePlan.dailyActions.map((action) => (
              <li key={action}>{action}</li>
            ))}
          </ol>
          <button type="button" className="secondary" onClick={() => copyText(totalCopy, 99)}>
            <DollarSign size={17} aria-hidden="true" />
            {copiedStep === 99 ? "Sequence copied" : "Copy full sequence"}
          </button>
        </aside>
      </section>
    </main>
  );
}
