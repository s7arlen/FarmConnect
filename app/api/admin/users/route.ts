import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { adminUserPatchSchema, paginationQuerySchema } from "@/lib/validations";
import { logSecurityEvent } from "@/lib/security-log";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["ADMIN"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const pagination = paginationQuerySchema.safeParse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    const page = pagination.success ? pagination.data.page : 1;
    const limit = pagination.success ? pagination.data.limit : 20;

    try {
      const { db } = await import("@/db");
      const { users } = await import("@/db/schema");
      const { desc } = await import("drizzle-orm");

      const allUsers = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
          status: users.status,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(limit)
        .offset((page - 1) * limit);

      return NextResponse.json({ users: allUsers, page, limit });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to fetch users" }, { status: 503 });
      }
      const demoUsers = [
        { id: "1", name: "Demo Buyer", email: "buyer@demo.com", role: "BUYER", status: "ACTIVE", createdAt: new Date("2024-01-15") },
        { id: "2", name: "Joseph D'Souza", email: "farmer@demo.com", role: "FARMER", status: "ACTIVE", createdAt: new Date("2023-12-01") },
        { id: "3", name: "Maria Saldanha", email: "maria@demo.farmconnect.in", role: "FARMER", status: "ACTIVE", createdAt: new Date("2023-11-10") },
        { id: "4", name: "Grand Hotel", email: "bulk@demo.com", role: "BULK_BUYER", status: "ACTIVE", createdAt: new Date("2024-02-05") },
      ];
      return NextResponse.json({ users: demoUsers, page, limit });
    }
  } catch {
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["ADMIN"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const body = await request.json();
    const parsed = adminUserPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const { userId, status } = parsed.data;
    const clientIp = getClientIp(request.headers);

    try {
      const { db } = await import("@/db");
      const { users } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [updated] = await db
        .update(users)
        .set({ status, updatedAt: new Date() })
        .where(eq(users.id, userId))
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          status: users.status,
          updatedAt: users.updatedAt,
        });

      if (!updated) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      await logSecurityEvent({
        eventType: "ADMIN_USER_STATUS",
        actorId: session.userId,
        targetId: userId,
        ip: clientIp,
        details: `status=${status}`,
      });

      return NextResponse.json({ user: updated });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to update user" }, { status: 503 });
      }
      return NextResponse.json({ user: { id: userId, status } });
    }
  } catch {
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
  }
}
