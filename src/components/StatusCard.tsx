import { DecisionStatus } from "@prisma/client";

type StatusCardProps = {
  decision: DecisionStatus;
  checklist: string[];
  escalation: string;
  notes?: string | null;
};

const labelMap: Record<DecisionStatus, string> = {
  ALLOWED: "Allowed",
  NEEDS_APPROVAL: "Needs Approval",
  NOT_ALLOWED: "Not Allowed"
};

export default function StatusCard({ decision, checklist, escalation, notes }: StatusCardProps) {
  return (
    <section className={`result-card status-${decision.toLowerCase()}`}>
      <h3>{labelMap[decision]}</h3>
      <p>{escalation}</p>
      {notes ? <p className="rule-notes">Rule note: {notes}</p> : null}
      <h4>Documentation Checklist</h4>
      <ul>
        {checklist.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
