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

  const { id } = req.query;
  if (typeof id !== "string") {
    res.status(400).json({ error: "Invalid role id" });
    return;
  }

  if (req.method === "PUT") {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input" });
      return;
    }

    const role = await prisma.role.update({
      where: { id },
      data: parsed.data
    });

    res.status(200).json({ role });
    return;
  }

  if (req.method === "DELETE") {
    await prisma.role.delete({ where: { id } });
    res.status(204).end();
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
}
