import type { NextApiRequest, NextApiResponse } from "next";
import { ActionCategory, RiskLevel } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().min(3),
  category: z.nativeEnum(ActionCategory),
  riskLevel: z.nativeEnum(RiskLevel),
  requiredDocumentation: z.array(z.string().min(1)).min(1),
  escalationContact: z.string().min(3)
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await requireAuth(req, res, ["Admin"]);
  if (!user) return;

  const { id } = req.query;
  if (typeof id !== "string") {
    res.status(400).json({ error: "Invalid action id" });
    return;
  }

  if (req.method === "PUT") {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
      return;
    }

    const action = await prisma.action.update({ where: { id }, data: parsed.data });
    res.status(200).json({ action });
    return;
  }

  if (req.method === "DELETE") {
    await prisma.action.delete({ where: { id } });
    res.status(204).end();
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
}
