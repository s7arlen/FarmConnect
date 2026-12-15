import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedSession } from "@/lib/session-server";

const patchSchema = z.object({
  id: z.string().min(1).max(128).optional(),
  markAllRead: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    try {
      const { db } = await import("@/db");
      const { notifications } = await import("@/db/schema");
      const { eq, desc } = await import("drizzle-orm");

      const rows = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, session.userId))
        .orderBy(desc(notifications.createdAt))
        .limit(30);

      const unreadCount = rows.filter((n) => !n.read).length;
      return NextResponse.json({ notifications: rows, unreadCount });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Failed to fetch notifications" },
          { status: 503 }
        );
      }
      return NextResponse.json({ notifications: [], unreadCount: 0 });
    }
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    try {
      const { db } = await import("@/db");
      const { notifications } = await import("@/db/schema");
      const { and, eq } = await import("drizzle-orm");

      if (parsed.data.markAllRead) {
        await db
          .update(notifications)
          .set({ read: true })
          .where(eq(notifications.userId, session.userId));
      } else if (parsed.data.id) {
        await db
          .update(notifications)
          .set({ read: true })
          .where(
            and(
              eq(notifications.id, parsed.data.id),
              eq(notifications.userId, session.userId)
            )
          );
      }

      return NextResponse.json({ success: true });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Failed to update notifications" },
          { status: 503 }
        );
      }
      return NextResponse.json({ success: true });
    }
  } catch {
    return NextResponse.json(
      { error: "Failed to update notifications" },
      { status: 500 }
    );
  }
}
