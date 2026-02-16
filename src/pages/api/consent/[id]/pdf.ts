import type { NextApiRequest, NextApiResponse } from "next";
import { createHash } from "crypto";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { renderProfessionalConsentPdf } from "@/services/consent/pdf-renderer";

function fallbackConsentIdentifier(consentId: string) {
  const clean = consentId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `MSC-${clean.slice(0, 8)}`;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const user = await requireAuth(req, res);
  if (!user) return;

  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!id) {
    res.status(400).json({ error: "Consent id is required" });
    return;
  }

  const consent = await (prisma.generatedConsent as any).findUnique({
    where: { id }
  });

  if (!consent) {
    res.status(404).json({ error: "Consent not found" });
    return;
  }

  const consentIdentifier = consent.consentIdentifier || fallbackConsentIdentifier(consent.id);
  const consentVersion = consent.consentVersion || "1.0";
  const generatedTimestamp = consent.generationTimestamp || consent.createdAt;

  const pdfBuffer = renderProfessionalConsentPdf({
    generatedText: consent.generatedText,
    consentId: consentIdentifier,
    consentVersion,
    generatedTimestamp
  });

  const pdfSha256 = createHash("sha256").update(pdfBuffer).digest("hex");
  if (consent.pdfSha256 !== pdfSha256) {
    await (prisma.generatedConsent as any).update({
      where: { id: consent.id },
      data: { pdfSha256 }
    });
  }

  const safeName = `${consent.patientName
    .replace(/[^a-z0-9]+/gi, "_")
    .toLowerCase()}_${consent.procedureCode.toLowerCase()}_consent.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=\"${safeName}\"`);
  res.setHeader("Content-Length", String(pdfBuffer.length));
  res.setHeader("X-Consent-Identifier", consentIdentifier);
  res.setHeader("X-Pdf-Sha256", pdfSha256);
  res.status(200).send(pdfBuffer);
}
