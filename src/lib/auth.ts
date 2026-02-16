import type { NextApiRequest, NextApiResponse } from "next";
import jwt from "jsonwebtoken";
import { parse, serialize } from "cookie";
import { prisma } from "@/lib/prisma";
import type { AuthTokenPayload } from "@/lib/types";

const AUTH_COOKIE = "medscope_auth";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
}

export function signAuthToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "12h" });
}

export function setAuthCookie(res: NextApiResponse, token: string) {
  res.setHeader(
    "Set-Cookie",
    serialize(AUTH_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12
    })
  );
}

export function clearAuthCookie(res: NextApiResponse) {
  res.setHeader(
    "Set-Cookie",
    serialize(AUTH_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0
    })
  );
}

export function readAuthToken(req: NextApiRequest): AuthTokenPayload | null {
  const cookies = parse(req.headers.cookie || "");
  const token = cookies[AUTH_COOKIE];
  if (!token) {
    return null;
  }
  try {
    return jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
  } catch {
    return null;
  }
}

export async function requireAuth(req: NextApiRequest, res: NextApiResponse, allowedRoles?: string[]) {
  const tokenPayload = readAuthToken(req);
  if (!tokenPayload) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: tokenPayload.userId },
    include: { role: true }
  });

  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }

  if (allowedRoles && !allowedRoles.includes(user.role.name)) {
    res.status(403).json({ error: "Forbidden" });
    return null;
  }

  return user;
}
