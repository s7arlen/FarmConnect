export type AppNotificationType =
  | "ORDER_PLACED"
  | "ORDER_ACCEPTED"
  | "ORDER_REJECTED"
  | "ORDER_READY"
  | "ORDER_COMPLETED"
  | "NEW_REVIEW"
  | "VERIFICATION_APPROVED"
  | "VERIFICATION_REJECTED"
  | "BULK_MATCH"
  | "SYSTEM";

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: AppNotificationType;
}): Promise<void> {
  try {
    const { db } = await import("@/db");
    const { notifications } = await import("@/db/schema");
    await db.insert(notifications).values({
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type || "SYSTEM",
      read: false,
    });
  } catch {
    // Best-effort notification insert; never fail primary transaction
  }
}
