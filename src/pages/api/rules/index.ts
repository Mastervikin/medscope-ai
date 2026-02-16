import type { NextApiRequest, NextApiResponse } from "next";
import { DecisionStatus, PatientContext, Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createRuleSchema = z.object({
  roleId: z.string().min(1),
  actionId: z.string().min(1),
  patientContext: z.nativeEnum(PatientContext),
  country: z.string().min(2),
  state: z.string().optional(),
  decision: z.nativeEnum(DecisionStatus),
  notes: z.string().optional()
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    if (req.method === "GET") {
      const rules = await prisma.scopeRule.findMany({
        orderBy: [{ country: "asc" }, { state: "asc" }, { updatedAt: "desc" }],
        include: {
          role: { select: { id: true, name: true } },
          action: { select: { id: true, name: true, category: true, riskLevel: true } }
        }
      });
      res.status(200).json({ rules });
      return;
    }

    const parsed = createRuleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
      return;
    }

    const role = await prisma.role.findUnique({ where: { id: parsed.data.roleId } });
    if (!role) {
      res.status(400).json({ error: "Invalid roleId" });
      return;
    }

    const action = await prisma.action.findUnique({ where: { id: parsed.data.actionId } });
    if (!action) {
      res.status(400).json({ error: "Invalid actionId" });
      return;
    }

    const rule = await prisma.scopeRule.create({
      data: {
        ...parsed.data,
        state: parsed.data.state || null
      }
    });
    res.status(201).json({ rule });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ error: "Rule already exists for this role/action/context/country/state" });
      return;
    }

    res.status(500).json({ error: "Internal server error" });
  }
}
