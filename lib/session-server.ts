import type { NextRequest } from "next/server";
import { getSessionFromRequest, type SessionPayload } from "@/lib/auth";

/**
 * Verifies a request session in Node.js API route handlers, including
 * server-side token revocation and active user status checks.
 */
export async function getVerifiedSession(
  request: NextRequest
): Promise<SessionPayload | null> {
  const session = await getSessionFromRequest(request);
  if (!session) return null;

  try {
    const { db } = await import("@/db");
    const { revokedTokens, users } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");

    const [revoked] = await db
      .select({ jti: revokedTokens.jti })
      .from(revokedTokens)
      .where(eq(revokedTokens.jti, session.jti));

    if (revoked) {
      return null;
    }

    // If user is a real DB user (not a local dev demo ID), confirm not suspended/deleted
    if (!session.userId.startsWith("demo-")) {
      const [user] = await db
        .select({ status: users.status })
        .from(users)
        .where(eq(users.id, session.userId));

      if (!user || user.status === "SUSPENDED") {
        return null;
      }
    }

    return session;
  } catch (error) {
    // In production, fail closed if session revocation cannot be verified
    if (process.env.NODE_ENV === "production") {
      console.error("Session verification DB error:", error);
      return null;
    }
    return session;
  }
}

/**
 * Revokes a session token server-side so it cannot be reused after logout or account deletion.
 */
export async function revokeSessionToken(session: SessionPayload): Promise<void> {
  try {
    const { db } = await import("@/db");
    const { revokedTokens } = await import("@/db/schema");

    await db
      .insert(revokedTokens)
      .values({
        jti: session.jti,
        userId: session.userId,
        expiresAt: new Date(session.exp * 1000),
      })
      .onConflictDoNothing();
  } catch (error) {
    if (process.env.NODE_ENV === "production") {
      console.error("Failed to persist token revocation:", error);
    }
  }
}
