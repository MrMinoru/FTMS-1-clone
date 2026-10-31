import type { CSSProperties } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Car,
  Flag,
  Hourglass,
  ListOrdered,
  Send,
  Unlink,
  type LucideIcon,
} from "lucide-react";
import type { Summary } from "../types";

type KpiCard = { name: string; value: number; icon: LucideIcon; tone: string };

export default function WorkflowKpiStrip({
  summary,
}: {
  summary: Summary | null;
}) {
  if (!summary) return null;
  const cards: KpiCard[] = [
    {
      name: "Awaiting decision",
      value: summary.for_approval,
      icon: Hourglass,
      tone: "#b88635",
    },
    {
      name: "Needs details",
      value: summary.needs_more_details,
      icon: AlertTriangle,
      tone: "#c05640",
    },
    {
      name: "Dispatch queue",
      value: summary.dispatch_queue,
      icon: ListOrdered,
      tone: "#247ba0",
    },
    {
      name: "Unassigned",
      value: summary.approved_unassigned,
      icon: Unlink,
      tone: "#7656a7",
    },
    {
      name: "Vehicle assigned",
      value: summary.approved_assigned,
      icon: Car,
      tone: "#16827a",
    },
    {
      name: "Ready for dispatch",
      value: summary.ready_for_dispatch,
      icon: Send,
      tone: "#2f855a",
    },
    {
      name: "Scheduled today",
      value: summary.scheduled_today,
      icon: CalendarClock,
      tone: "#4f6d7a",
    },
    {
      name: "High priority",
      value: summary.high_priority,
      icon: Flag,
      tone: "#8f1d35",
    },
  ];

  return (
    <section className="workflow-summary" aria-label="Overall Workflow">
      <div
        className="kpi-grid kpi-grid--wide kpi-grid--workspace"
        aria-label="Global transport request status summary"
      >
        {cards.map(({ name, value, icon: Icon, tone }) => (
          <article
            className="kpi-card card"
            key={name}
            style={{ "--tone": tone } as CSSProperties}
          >
            <div className="kpi-card__icon">
              <Icon aria-hidden="true" />
            </div>
            <div className="kpi-card__body">
              <strong>{value}</strong>
              <span>{name}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
