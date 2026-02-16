type ProcedureTemplateInput = {
  code: string;
  name: string;
  description: string;
  baseBenefits: string[];
  baseRisks: string[];
};

type HistoryRiskInput = {
  key: string;
  label: string;
  riskStatement: string;
};

type StructuredConsentInput = {
  patientName: string;
  age: number;
  procedure: ProcedureTemplateInput;
  selectedRisks: HistoryRiskInput[];
};

function listOrFallback(values: string[], fallback: string) {
  return values.length ? values.map((value) => `- ${value}`).join("\n") : `- ${fallback}`;
}

function buildBaseConsentText(input: StructuredConsentInput) {
  const personalizedRiskStatements = input.selectedRisks.map((risk) => `${risk.label}: ${risk.riskStatement}`);

  return [
    "DENTAL INFORMED CONSENT",
    "",
    "INTRODUCTION",
    `This consent form is for ${input.patientName}, age ${input.age}. It explains the planned treatment, expected benefits, known risks, and post-treatment considerations. Please read each section carefully and discuss questions with your dentist before signing.`,
    "",
    "PROCEDURE EXPLANATION",
    `Procedure: ${input.procedure.name} (${input.procedure.code})`,
    input.procedure.description,
    "",
    "BENEFITS",
    listOrFallback(input.procedure.baseBenefits, "Standard therapeutic benefits were discussed by the treating dentist."),
    "",
    "RISKS",
    "General and procedure-specific risks include:",
    listOrFallback(input.procedure.baseRisks, "No base risks were configured for this template."),
    "",
    "Personalized history-related risks include:",
    listOrFallback(personalizedRiskStatements, "No additional personalized risk factors were selected."),
    "",
    "POST-OP CONSIDERATIONS",
    "- Follow all verbal and written post-operative instructions.",
    "- Use prescribed medications exactly as directed.",
    "- Contact the dental office urgently for severe pain, fever, worsening swelling, or persistent bleeding.",
    "- Attend all follow-up appointments to monitor healing and treatment outcome.",
    "",
    "ACKNOWLEDGMENT",
    "I acknowledge that the nature of this procedure, alternatives, expected benefits, and potential risks have been explained to me in understandable language.",
    "",
    "Patient Signature: ____________________",
    "Dentist Signature: ____________________",
    "Date: ____________________"
  ].join("\n");
}

function buildAiRewritePrompt(baseText: string, input: StructuredConsentInput) {
  return {
    instruction:
      "Rewrite the consent into legally structured, patient-friendly dental informed consent language. Keep plain text and section headings. Do not invent new clinical facts.",
    payload: {
      patientName: input.patientName,
      age: input.age,
      procedure: input.procedure,
      selectedRisks: input.selectedRisks,
      draftConsent: baseText
    }
  };
}

async function rewriteWithAI(baseText: string, input: StructuredConsentInput) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return baseText;

  const prompt = buildAiRewritePrompt(baseText, input);

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        input: [
          {
            role: "system",
            content:
              "You draft dental informed consent documents. Output plain text only with clear legal sections."
          },
          {
            role: "user",
            content: JSON.stringify(prompt)
          }
        ]
      })
    });

    if (!response.ok) return baseText;

    const payload = (await response.json()) as { output_text?: string };
    const aiText = payload.output_text?.trim();

    return aiText || baseText;
  } catch {
    return baseText;
  }
}

export async function generateStructuredConsent(input: StructuredConsentInput) {
  const baseText = buildBaseConsentText(input);
  const generatedText = await rewriteWithAI(baseText, input);

  return { generatedText };
}
