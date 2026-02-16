import type { NextApiRequest, NextApiResponse } from "next";
import { ActionCategory, Prisma, RiskLevel } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createActionSchema = z.object({
  name: z.string().min(3),
  category: z.nativeEnum(ActionCategory),
  riskLevel: z.nativeEnum(RiskLevel),
  requiredDocumentation: z.array(z.string().min(1)).min(1),
  escalationContact: z.string().min(3)
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    if (req.method === "GET") {
      const { category } = req.query;

      const where =
        typeof category === "string" && Object.values(ActionCategory).includes(category as ActionCategory)
          ? { category: category as ActionCategory }
          : {};

      const actions = await prisma.action.findMany({
        where,
        orderBy: { name: "asc" }
      });

      res.status(200).json({ actions });
      return;
    }

    const parsed = createActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
      return;
    }

    const action = await prisma.action.create({
      data: parsed.data
    });
    res.status(201).json({ action });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ error: "Action already exists" });
      return;
    }

    res.status(500).json({ error: "Internal server error" });
  }
}
