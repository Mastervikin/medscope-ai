import type { NextApiRequest, NextApiResponse } from "next";
import { DecisionStatus, PatientContext } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  roleId: z.string().min(1),
  actionId: z.string().min(1),
  patientContext: z.nativeEnum(PatientContext),
  country: z.string().min(2),
  state: z.string().optional(),
  decision: z.nativeEnum(DecisionStatus),
  notes: z.string().optional()
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await requireAuth(req, res, ["Admin"]);
  if (!user) return;

  if (req.method === "GET") {
    const scopeRules = await prisma.scopeRule.findMany({
      orderBy: [{ country: "asc" }, { state: "asc" }],
      include: {
        role: { select: { id: true, name: true } },
        action: { select: { id: true, name: true, category: true } }
      }
    });
    res.status(200).json({ scopeRules });
    return;
  }

  if (req.method === "POST") {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
      return;
    }

    const scopeRule = await prisma.scopeRule.create({
      data: {
        ...parsed.data,
        state: parsed.data.state || null
      }
    });

    res.status(201).json({ scopeRule });
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
}
