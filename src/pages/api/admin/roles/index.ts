import type { NextApiRequest, NextApiResponse } from "next";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().min(2),
  description: z.string().optional()
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await requireAuth(req, res, ["Admin"]);
  if (!user) return;

  if (req.method === "GET") {
    const roles = await prisma.role.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { users: true, scopeRules: true } }
      }
    });
    res.status(200).json({ roles });
    return;
  }

  if (req.method === "POST") {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input" });
      return;
    }

    const role = await prisma.role.create({
      data: parsed.data
    });

    res.status(201).json({ role });
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
}
