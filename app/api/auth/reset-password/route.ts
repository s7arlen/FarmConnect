import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { resetPasswordSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/security-log";

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`reset_ip_${clientIp}`, 5, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many reset attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid reset request." },
        { status: 400 }
      );
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(parsed.data.token.trim())
      .digest("hex");

    const { db } = await import("@/db");
    const { passwordResetTokens, users } = await import("@/db/schema");
    const { and, eq, gt, isNull } = await import("drizzle-orm");

    const now = new Date();
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const updatedUserId = await db.transaction(async (tx) => {
      // Atomically claim the single-use unexpired token
      const [claimed] = await tx
        .update(passwordResetTokens)
        .set({ usedAt: now })
        .where(
          and(
            eq(passwordResetTokens.tokenHash, tokenHash),
            isNull(passwordResetTokens.usedAt),
            gt(passwordResetTokens.expiresAt, now)
          )
        )
        .returning({ userId: passwordResetTokens.userId });

      if (!claimed) {
        return null;
      }

      await tx
        .update(users)
        .set({ passwordHash, updatedAt: now })
        .where(eq(users.id, claimed.userId));

      return claimed.userId;
    });

    if (!updatedUserId) {
      return NextResponse.json(
        { error: "Reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    await logSecurityEvent({
      eventType: "PASSWORD_RESET_COMPLETED",
      actorId: updatedUserId,
      ip: clientIp,
    });

    return NextResponse.json({
      success: true,
      message: "Your password has been updated. You can now log in.",
    });
  } catch {
    console.error("Reset password error");
    return NextResponse.json(
      { error: "Unable to reset password. Please try again later." },
      { status: 500 }
    );
  }
}
