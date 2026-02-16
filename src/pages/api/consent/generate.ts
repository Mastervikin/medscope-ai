import type { NextApiRequest, NextApiResponse } from "next";
import { createHash, randomUUID } from "crypto";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateConsentText } from "@/services/consent/text-generator";
import { renderProfessionalConsentPdf } from "@/services/consent/pdf-renderer";

const CONSENT_VERSION = "2.0";
const TEMPLATE_VERSION = "2.0";

const generateSchema = z.object({
  patientName: z.string().min(1),
  age: z.number().int().min(0),
  guardianName: z.string().trim().optional(),
  procedureCode: z.string().min(1),
  selectedRiskKeys: z.array(z.string()).default([]),
  clinicalIndication: z.string().min(5),
  jurisdiction: z
    .object({
      country: z.string().min(2),
      state: z.string().min(2).optional()
    })
    .default({ country: "US" })
});

function buildConsentIdentifier() {
  return `MSC-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const user = await requireAuth(req, res);
  if (!user) return;

  const parsed = generateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }

  const {
    patientName,
    age,
    guardianName,
    procedureCode,
    selectedRiskKeys,
    clinicalIndication,
    jurisdiction
  } = parsed.data;

console.log("BODY RECEIVED:", parsed.data);

  if (age < 18 && !guardianName?.trim()) {
    res.status(400).json({ error: "guardianName is required for patients under 18" });
    return;
  }

  const procedure = await prisma.procedureTemplate.findUnique({
    where: { code: procedureCode }
  });

  if (!procedure) {
    res.status(404).json({ error: "ProcedureTemplate not found" });
    return;
  }

  const selectedRisks = selectedRiskKeys.length
    ? await prisma.historyRisk.findMany({
        where: { key: { in: selectedRiskKeys } },
        orderBy: { label: "asc" }
      })
    : [];

  const consentClauseClient = (prisma as unknown as { consentClause?: { findMany: (args: unknown) => Promise<Array<{ title?: string | null; body: string }>> } }).consentClause;
  const jurisdictionClauses = consentClauseClient
    ? await consentClauseClient.findMany({
        where: {
          country: jurisdiction.country,
          isActive: true,
          OR: [{ state: jurisdiction.state ?? null }, { state: null }]
        },
        orderBy: [{ isRequired: "desc" }, { clauseKey: "asc" }],
        select: { title: true, body: true }
      })
    : [];

  const generationTimestamp = new Date();
  const consentIdentifier = buildConsentIdentifier();
  const storedRiskKeys = selectedRisks.map((risk: { key: string }) => risk.key);

  const generated = generateConsentText({
    patientName,
    age,
    guardianName: guardianName?.trim() || undefined,
    procedure,
    selectedRisks,
    jurisdiction,
    consentIdentifier,
    consentVersion: CONSENT_VERSION,
    templateVersion: TEMPLATE_VERSION,
    generationTimestamp,
    clinicalIndication,
    jurisdictionClauses
  });

  const createdConsent = await (prisma.generatedConsent as any).create({
    data: {
      patientName,
      age,
      guardianName: guardianName?.trim() || null,
      procedureCode,
      selectedRisks: storedRiskKeys,
      generatedText: generated.generatedText,
      jurisdictionCountry: jurisdiction.country,
      jurisdictionState: jurisdiction.state ?? null,
      clinicalIndication,
      consentIdentifier,
      riskScore: generated.totalRiskScore,
      totalRiskScore: generated.totalRiskScore,
      highRiskAcknowledgementRequired: generated.highRiskAcknowledgementRequired,
      consentVersion: CONSENT_VERSION,
      templateVersion: TEMPLATE_VERSION,
      generationTimestamp,
      generatedByUserId: user.id
    }
  });

  const pdfBuffer = renderProfessionalConsentPdf({
    generatedText: generated.generatedText,
    consentId: consentIdentifier,
    consentVersion: CONSENT_VERSION,
    generatedTimestamp: generationTimestamp
  });

  const pdfSha256 = createHash("sha256").update(pdfBuffer).digest("hex");

  await (prisma.generatedConsent as any).update({
    where: { id: createdConsent.id },
    data: { pdfSha256 }
  });

  const safeName = `${patientName.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}_${procedureCode.toLowerCase()}_consent.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=\"${safeName}\"`);
  res.setHeader("Content-Length", String(pdfBuffer.length));
  res.setHeader("X-Consent-Record-Id", createdConsent.id);
  res.setHeader("X-Consent-Identifier", consentIdentifier);
  res.setHeader("X-Risk-Score", String(generated.totalRiskScore));
  res.setHeader("X-Risk-Classification", generated.riskClassification);
  res.setHeader("X-Pdf-Sha256", pdfSha256);
  res.status(200).send(pdfBuffer);
}
