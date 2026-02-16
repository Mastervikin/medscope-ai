import type { NextApiRequest, NextApiResponse } from "next";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const user = await requireAuth(req, res);
  if (!user) return;

  const consents = await prisma.generatedConsent.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      patientName: true,
      age: true,
      procedureCode: true,
      selectedRisks: true,
      createdAt: true
    }
  });

  res.status(200).json({ consents });
}
