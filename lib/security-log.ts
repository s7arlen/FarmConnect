export type SecurityEventType =
  | "LOGIN_SUCCESS"
  | "LOGIN_FAILED"
  | "LOGOUT"
  | "REGISTER_SUCCESS"
  | "PASSWORD_RESET_REQUESTED"
  | "PASSWORD_RESET_COMPLETED"
  | "ACCOUNT_DELETED"
  | "ADMIN_USER_STATUS"
  | "ADMIN_FARMER_VERIFY"
  | "ADMIN_REPORT_UPDATED"
  | "ADMIN_SETTINGS_UPDATED"
  | "ORDER_PAYMENT_UPDATED"
  | "RATE_LIMIT_EXCEEDED";

export interface SecurityEventInput {
  eventType: SecurityEventType;
  actorId?: string | null;
  targetId?: string | null;
  ip?: string | null;
  details?: string | null;
}

/**
 * Emits a structured security audit log without secrets, passwords, or raw tokens.
 */
export async function logSecurityEvent(input: SecurityEventInput): Promise<void> {
  const payload = {
    ts: new Date().toISOString(),
    eventType: input.eventType,
    actorId: input.actorId || null,
    targetId: input.targetId || null,
    ip: input.ip || null,
    details: input.details || null,
  };

  console.info("[SECURITY_EVENT]", JSON.stringify(payload));

  try {
    const { db } = await import("@/db");
    const { securityEvents } = await import("@/db/schema");
    await db.insert(securityEvents).values({
      eventType: input.eventType,
      actorId: input.actorId || null,
      targetId: input.targetId || null,
      ip: input.ip || null,
      details: input.details || null,
    });
  } catch {
    // Console structured log already recorded; avoid failing business flow on log sink error
  }
}
