import { ActionCategory, DecisionStatus, PatientContext } from "@prisma/client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import Layout from "@/components/Layout";
import StatusCard from "@/components/StatusCard";

type UserPayload = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type ActionRecord = {
  id: string;
  name: string;
  category: ActionCategory;
  riskLevel: string;
};

type AnalyzerResult = {
  decision: DecisionStatus;
  documentationChecklist: string[];
  escalationInstructions: string;
  matchedRuleNotes?: string | null;
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserPayload | null>(null);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [scenarioDescription, setScenarioDescription] = useState("");
  const [category, setCategory] = useState<ActionCategory>(ActionCategory.CLINICAL);
  const [actionId, setActionId] = useState("");
  const [patientContext, setPatientContext] = useState<PatientContext>(PatientContext.INPATIENT);
  const [country, setCountry] = useState("India");
  const [state, setState] = useState("Karnataka");
  const [result, setResult] = useState<AnalyzerResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      const me = await fetch("/api/auth/me");
      if (!me.ok) {
        router.push("/");
        return;
      }
      const mePayload = await me.json();
      setUser(mePayload.user);

      const actionRes = await fetch("/api/actions");
      const actionPayload = await actionRes.json();
      setActions(actionPayload.actions || []);
    };

    bootstrap();
  }, [router]);

  const filteredActions = useMemo(
    () => actions.filter((action) => action.category === category),
    [actions, category]
  );

  useEffect(() => {
    setActionId(filteredActions[0]?.id || "");
  }, [filteredActions]);

  const submitScenario = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/scenario/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioDescription,
          actionId,
          patientContext,
          country,
          state
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Unable to analyze scenario");
      }
      setResult(payload);
    } catch (error) {
      setResult({
        decision: DecisionStatus.NOT_ALLOWED,
        documentationChecklist: [],
        escalationInstructions: error instanceof Error ? error.message : "Unexpected error"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout roleName={user?.role}>
      <section className="card">
        <h2>Scenario Analyzer</h2>
        <form className="grid-form" onSubmit={submitScenario}>
          <label>
            Scenario description
            <textarea
              value={scenarioDescription}
              onChange={(e) => setScenarioDescription(e.target.value)}
              minLength={10}
              required
            />
          </label>

          <label>
            Action category
            <select value={category} onChange={(e) => setCategory(e.target.value as ActionCategory)}>
              {Object.values(ActionCategory).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label>
            Action
            <select value={actionId} onChange={(e) => setActionId(e.target.value)} required>
              {filteredActions.map((action) => (
                <option key={action.id} value={action.id}>
                  {action.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Patient context
            <select
              value={patientContext}
              onChange={(e) => setPatientContext(e.target.value as PatientContext)}
            >
              {Object.values(PatientContext).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label>
            Country
            <input value={country} onChange={(e) => setCountry(e.target.value)} required />
          </label>

          <label>
            State
            <input value={state} onChange={(e) => setState(e.target.value)} placeholder="Optional" />
          </label>

          <button disabled={loading} type="submit">
            {loading ? "Analyzing..." : "Analyze Scenario"}
          </button>
        </form>
      </section>

      {result ? (
        <StatusCard
          decision={result.decision}
          checklist={result.documentationChecklist}
          escalation={result.escalationInstructions}
          notes={result.matchedRuleNotes}
        />
      ) : null}
    </Layout>
  );
}
