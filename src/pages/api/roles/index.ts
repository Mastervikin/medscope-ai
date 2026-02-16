import type { NextApiRequest, NextApiResponse } from "next";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createRoleSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional()
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    if (req.method === "GET") {
      const roles = await prisma.role.findMany({
        orderBy: { name: "asc" }
      });
      res.status(200).json({ roles });
      return;
    }

    const parsed = createRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
      return;
    }

    const role = await prisma.role.create({ data: parsed.data });
    res.status(201).json({ role });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ error: "Role already exists" });
      return;
    }

    res.status(500).json({ error: "Internal server error" });
  }
}
