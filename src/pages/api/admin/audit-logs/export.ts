import type { NextApiRequest, NextApiResponse } from "next";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/csv";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await requireAuth(req, res, ["Admin", "Reviewer"]);
  if (!user) return;

  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const logs = await prisma.scenarioLog.findMany({
    take: 1000,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true } },
      action: { select: { name: true, category: true } }
    }
  });

  const csv = toCsv(
    logs.map((log) => ({
      id: log.id,
      timestamp: log.createdAt.toISOString(),
      userName: log.user.name,
      userEmail: log.user.email,
      roleEvaluated: log.roleEvaluated,
      action: log.action.name,
      category: log.action.category,
      patientContext: log.patientContext,
      country: log.country,
      state: log.state || "",
      decision: log.decision,
      scenarioDescription: log.scenarioDescription,
      escalationInstructions: log.escalationInstructions
    }))
  );

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", 'attachment; filename="scenario-audit-logs.csv"');
  res.status(200).send(csv);
}
