import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import Layout from "@/components/Layout";

type UserPayload = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type ProcedureTemplate = {
  id: string;
  code: string;
  name: string;
  description: string;
  baseBenefits: string[];
  baseRisks: string[];
};

type HistoryRisk = {
  id: string;
  key: string;
  label: string;
  riskStatement: string;
};

export default function ConsentPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserPayload | null>(null);
  const [procedures, setProcedures] = useState<ProcedureTemplate[]>([]);
  const [historyRisks, setHistoryRisks] = useState<HistoryRisk[]>([]);

  const [patientName, setPatientName] = useState("");
  const [age, setAge] = useState<number | "">("");
  const [clinicalIndication, setClinicalIndication] = useState("");
  const [procedureCode, setProcedureCode] = useState("");
  const [selectedRiskKeys, setSelectedRiskKeys] = useState<string[]>([]);

  const [generatedText, setGeneratedText] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      const me = await fetch("/api/auth/me");
      if (!me.ok) {
        router.push("/");
        return;
      }

      const optionsRes = await fetch("/api/consent/procedures");
      if (!optionsRes.ok) return;

      const payload = await optionsRes.json();
      const nextProcedures = payload.procedures || [];
      setProcedures(nextProcedures);
      setHistoryRisks(payload.historyRisks || []);
      setProcedureCode(nextProcedures[0]?.code || "");
    };

    bootstrap();
  }, [router]);

  const selectedProcedure = useMemo(
    () => procedures.find((procedure) => procedure.code === procedureCode),
    [procedures, procedureCode]
  );

  const toggleRisk = (key: string) => {
    setSelectedRiskKeys((current) =>
      current.includes(key) ? current.filter((value) => value !== key) : [...current, key]
    );
  };

  const onGenerate = async (event: FormEvent) => {
    event.preventDefault();

    if (!clinicalIndication.trim()) {
      setStatus("Please provide the clinical indication before generating consent.");
      return;
    }

    setLoading(true);
    setStatus("");

    try {
      const response = await fetch("/api/consent/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          age: Number(age),
          procedureCode,
          selectedRiskKeys,
          clinicalIndication
        })
      });

      if (!response.ok) {
        const errorPayload = await response.json();
        throw new Error(errorPayload.error || "Failed to generate consent");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "consent.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();

      setStatus("Consent generated successfully.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to generate consent.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout roleName={user?.role}>
      <section className="card">
        <h2>Smart Dental Consent Generator</h2>
        <p className="rule-notes">Generate a structured consent form and export it as a printable PDF.</p>

        <form className="consent-form" onSubmit={onGenerate}>
          <div className="consent-columns">
            <div className="card consent-subcard">
              <h3>Patient</h3>
              <label>
                Patient Name
                <input value={patientName} onChange={(e) => setPatientName(e.target.value)} required />
              </label>
              <label>
                Age
                <input
                  type="number"
                  min={0}
                  value={age}
                  onChange={(e) => setAge(e.target.value === "" ? "" : Number(e.target.value))}
                  required
                />
              </label>
            </div>

            <div className="card consent-subcard">
              <h3>Procedure</h3>
              <label>
                Procedure Template
                <select value={procedureCode} onChange={(e) => setProcedureCode(e.target.value)} required>
                  {procedures.map((procedure) => (
                    <option key={procedure.id} value={procedure.code}>
                      {procedure.name} ({procedure.code})
                    </option>
                  ))}
                </select>
              </label>

              {selectedProcedure ? (
                <div className="procedure-preview">
                  <p>
                    <strong>Description:</strong> {selectedProcedure.description}
                  </p>
                </div>
              ) : null}

              <label>
                Clinical Indication
                <textarea
                  value={clinicalIndication}
                  onChange={(e) => setClinicalIndication(e.target.value)}
                  placeholder="Describe the clinical reason for this procedure."
                  required
                />
              </label>
            </div>
          </div>

          <div className="card consent-subcard">
            <h3>History Risks</h3>
            <div className="risk-grid">
              {historyRisks.map((risk) => (
                <label key={risk.id} className="risk-item">
                  <input
                    type="checkbox"
                    checked={selectedRiskKeys.includes(risk.key)}
                    onChange={() => toggleRisk(risk.key)}
                  />
                  <span>{risk.label}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            disabled={loading || !procedureCode || age === "" || !patientName.trim() || !clinicalIndication.trim()}
            type="submit"
          >
            {loading ? "Generating..." : "Generate Consent"}
          </button>
        </form>

        {status ? <p className="rule-notes">{status}</p> : null}
      </section>

      <section className="card">
        <h3>Preview</h3>
        {generatedText ? <pre className="consent-preview">{generatedText}</pre> : <p className="rule-notes">No consent generated yet.</p>}
        <div className="consent-actions">
          <button type="button" disabled={!pdfUrl} onClick={() => window.open(pdfUrl, "_blank", "noopener,noreferrer")}>
            Download PDF
          </button>
        </div>
      </section>
    </Layout>
  );
}
