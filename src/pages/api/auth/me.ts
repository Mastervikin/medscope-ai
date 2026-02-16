import type { NextApiRequest, NextApiResponse } from "next";
import { requireAuth } from "@/lib/auth";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const user = await requireAuth(req, res);
  if (!user) return;

  res.status(200).json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role.name,
      roleId: user.roleId
    }
  });
}
