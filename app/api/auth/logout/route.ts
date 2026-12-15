import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getSessionFromRequest } from "@/lib/auth";
import { revokeSessionToken } from "@/lib/session-server";
import { logSecurityEvent } from "@/lib/security-log";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (session) {
    await revokeSessionToken(session);
    await logSecurityEvent({
      eventType: "LOGOUT",
      actorId: session.userId,
      ip: getClientIp(request.headers),
    });
  }

  const response = NextResponse.json({ success: true });
  return clearSessionCookie(response);
}
