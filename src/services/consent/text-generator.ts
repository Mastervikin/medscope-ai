const HIGH_RISK_THRESHOLD = 7;

export type TextGeneratorRisk = {
  key: string;
  label: string;
  riskStatement: string;
  severityWeight?: number;
};

export type TextGeneratorProcedure = {
  code: string;
  name: string;
  description: string;
  procedureBaseRisk?: number;
  baseBenefits: string[];
  baseRisks: string[];
};

export type JurisdictionInput = {
  country: string;
  state?: string;
};

export type TextGeneratorInput = {
  patientName: string;
  age: number;
  guardianName?: string;
  procedure: TextGeneratorProcedure;
  selectedRisks: TextGeneratorRisk[];
  jurisdiction: JurisdictionInput;
  consentIdentifier: string;
  consentVersion: string;
  templateVersion: string;
  generationTimestamp: Date;
  clinicalIndication: string;
  jurisdictionClauses: Array<{ title?: string | null; body: string }>;
};

export type GeneratedConsentTextResult = {
  generatedText: string;
  totalRiskScore: number;
  riskClassification: "Low" | "Moderate" | "High";
  highRiskAcknowledgementRequired: boolean;
  isMinor: boolean;
};

function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

function toBulletLines(items: string[], fallback: string) {
  const source = items.length ? items : [fallback];
  return source.map((item) => `- ${item}`);
}

function procedureLikelyNeedsAnesthesia(procedure: TextGeneratorProcedure) {
  const joined = `${procedure.code} ${procedure.name} ${procedure.description}`.toLowerCase();
  const signals = [
    "extraction",
    "surgery",
    "surgical",
    "implant",
    "sedation",
    "anesthesia",
    "root canal",
    "endodontic"
  ];

  return signals.some((signal) => joined.includes(signal));
}

export function computePatientRiskScore(risks: TextGeneratorRisk[]) {
  return risks.reduce((sum, risk) => {
    const weight = typeof risk.severityWeight === "number" ? risk.severityWeight : 1;
    const normalized = Math.max(1, Math.min(5, weight));
    return sum + normalized;
  }, 0);
}

function classifyRiskScore(totalRiskScore: number): "Low" | "Moderate" | "High" {
  if (totalRiskScore >= HIGH_RISK_THRESHOLD) return "High";
  if (totalRiskScore >= 4) return "Moderate";
  return "Low";
}

export function generateConsentText(input: TextGeneratorInput): GeneratedConsentTextResult {
  const isMinor = input.age < 18;
  const historyRiskScore = computePatientRiskScore(input.selectedRisks);
  const procedureBaseRisk = Math.max(0, Math.min(5, input.procedure.procedureBaseRisk ?? 1));
  const totalRiskScore = procedureBaseRisk + historyRiskScore;
  const riskClassification = classifyRiskScore(totalRiskScore);
  const highRiskAcknowledgementRequired = totalRiskScore >= HIGH_RISK_THRESHOLD;
  const formattedDate = formatDate(input.generationTimestamp);
  const needsAnesthesiaDisclosure = procedureLikelyNeedsAnesthesia(input.procedure);

  const benefits = toBulletLines(
    input.procedure.baseBenefits,
    "Expected therapeutic benefits were discussed based on diagnosis and treatment goals."
  );
  const generalRisks = toBulletLines(
    input.procedure.baseRisks,
    "General risks include pain, bleeding, swelling, infection, sensitivity, and need for additional care."
  );
  const personalized = toBulletLines(
    input.selectedRisks.map((risk) => {
      const weight = typeof risk.severityWeight === "number" ? risk.severityWeight : 1;
      return `${risk.label} (severity ${Math.max(1, Math.min(5, weight))}/5): ${risk.riskStatement}`;
    }),
    "No additional personalized medical risk modifiers were identified."
  );

  const jurisdictionLabel = input.jurisdiction.state
    ? `${input.jurisdiction.country}-${input.jurisdiction.state}`
    : input.jurisdiction.country;

  const legalClauses = input.jurisdictionClauses.length
    ? input.jurisdictionClauses.flatMap((clause) => {
        const lines: string[] = [];
        if (clause.title) {
          lines.push(`${clause.title}: ${clause.body}`);
        } else {
          lines.push(clause.body);
        }
        return lines;
      })
    : ["This consent is interpreted under applicable local healthcare and informed consent requirements."];

  const anesthesiaDisclosure = needsAnesthesiaDisclosure
    ? "This procedure may involve local anesthesia and/or sedation. Discussed risks include numbness, bruising, allergic reaction, nausea, dizziness, respiratory depression, cardiovascular events, and rare serious complications. Appropriate monitoring and emergency response protocols are available."
    : "This procedure is not typically performed with advanced anesthesia. If local anesthesia is used, associated risks include temporary numbness, bruising at injection site, discomfort, and rare allergic reaction.";

  const lines = [
    "MEDSCOPE ASSIST DENTAL CLINIC",
    "------------------------------------------------------------",
    `Informed Consent for ${input.procedure.name}`,
    "",
    "PATIENT INFORMATION",
    `Patient Name: ${input.patientName}`,
    `Age: ${input.age}`,
    `Date: ${formattedDate}`,
    `Consent ID: ${input.consentIdentifier}`,
    `Jurisdiction: ${jurisdictionLabel}`,
    "",
    "CLINICAL INDICATION",
    input.clinicalIndication,
    "",
    "PROCEDURE DESCRIPTION",
    input.procedure.description ||
      "The proposed dental procedure, expected approach, goals, and follow-up were explained in understandable language.",
    "",
    "BENEFITS",
    ...benefits,
    "",
    "GENERAL RISKS",
    ...generalRisks,
    "",
    "PERSONALIZED MEDICAL CONSIDERATIONS",
    ...personalized,
    "",
    "RISK CLASSIFICATION",
    `${riskClassification} (Total Risk Score: ${totalRiskScore})`,
    "",
    "ALTERNATIVES TO TREATMENT",
    "You may choose not to undergo this procedure. Possible consequences include continued pain, progression of disease, and impaired function.",
    "",
    "ANESTHESIA DISCLOSURE",
    anesthesiaDisclosure,
    "",
    "POST-OPERATIVE INSTRUCTIONS SUMMARY",
    "Follow all post-treatment instructions, take medications as prescribed, maintain appropriate oral hygiene, avoid trauma to the treated area, and seek prompt care for uncontrolled pain, fever, persistent bleeding, or worsening swelling.",
    "",
    "JURISDICTION-SPECIFIC LEGAL CLAUSES",
    ...legalClauses,
    "",
    "NO GUARANTEE STATEMENT",
    "No outcome can be guaranteed. Individual healing responses vary.",
    "",
    "VOLUNTARY AGREEMENT",
    "By signing below, the patient acknowledges understanding the information and consents voluntarily.",
    "",
    `AUDIT METADATA: consentVersion=${input.consentVersion}; templateVersion=${input.templateVersion}; generationTimestamp=${input.generationTimestamp.toISOString()}`
  ];

  if (highRiskAcknowledgementRequired) {
    lines.push("");
    lines.push("ENHANCED RISK DISCLOSURE");
    lines.push(
      `Based on procedure baseline risk and selected medical risk factors, the total risk score is ${totalRiskScore}. This indicates an increased probability of complications, including delayed healing, adverse clinical events, and the potential need for additional interventions.`
    );
  }

  if (isMinor) {
    lines.push("");
    lines.push("MINOR CONSENT CLAUSE");
    lines.push(
      "The patient is a minor. A parent or legal guardian has reviewed the treatment information, had the opportunity to ask questions, and provides authorization for treatment."
    );
  }

  lines.push("");
  lines.push("SIGNATURES");
  lines.push("Patient Signature: ________________________________");
  lines.push("Doctor Signature: _________________________________");
  lines.push("Date: ____________________________________________");

  if (isMinor) {
    lines.push("Guardian Name: ___________________________________");
    lines.push("Guardian Signature: _______________________________");
  }

  if (highRiskAcknowledgementRequired) {
    lines.push("Patient acknowledges elevated procedural risk: ________________________________");
  }

  return {
    generatedText: lines.join("\n"),
    totalRiskScore,
    riskClassification,
    highRiskAcknowledgementRequired,
    isMinor
  };
}
