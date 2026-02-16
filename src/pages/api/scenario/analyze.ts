import type { NextApiRequest, NextApiResponse } from "next";
import { PatientContext } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { evaluateScenario } from "@/lib/decision-engine";
import { sanitizeScenarioForAudit } from "@/lib/privacy";
import { prisma } from "@/lib/prisma";

const analyzerSchema = z.object({
  scenarioDescription: z.string().min(10),
  actionId: z.string().min(1),
  patientContext: z.nativeEnum(PatientContext),
  country: z.string().min(2),
  state: z.string().optional()
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const user = await requireAuth(req, res);
  if (!user) return;

  const parsed = analyzerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }

  const output = await evaluateScenario({
    ...parsed.data,
    roleId: user.roleId
  });

  await prisma.scenarioLog.create({
    data: {
      userId: user.id,
      actionId: parsed.data.actionId,
      scenarioDescription: sanitizeScenarioForAudit(parsed.data.scenarioDescription),
      actionCategory: output.actionCategory,
      patientContext: parsed.data.patientContext,
      country: parsed.data.country,
      state: parsed.data.state || null,
      decision: output.decision,
      documentationChecklist: output.documentationChecklist,
      escalationInstructions: output.escalationInstructions,
      roleEvaluated: user.role.name
    }
  });

  res.status(200).json(output);
}
