import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getVerifiedSession } from "@/lib/session-server";
import { sendTransactionalEmail } from "@/lib/email";
import { getBaseUrl } from "@/lib/oauth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const verifySchema = z.object({
  token: z.string().min(32).max(256).optional(),
  resend: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`verify_ip_${clientIp}`, 10, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many verification attempts. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification request" }, { status: 400 });
    }

    if (parsed.data.resend) {
      const session = await getVerifiedSession(request);
      if (!session) {
        return NextResponse.json({ error: "Authentication required" }, { status: 401 });
      }

      const { db } = await import("@/db");
      const { emailVerificationTokens } = await import("@/db/schema");
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

      await db.insert(emailVerificationTokens).values({
        userId: session.userId,
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      const verifyUrl = `${getBaseUrl(request)}/verify?token=${rawToken}`;
      await sendTransactionalEmail({
        to: session.email,
        subject: "Verify your FarmConnect email",
        text: `Verify your email address: ${verifyUrl}`,
        html: `<p>Click to verify your email address: <a href="${verifyUrl}">Verify Email</a></p>`,
      });

      return NextResponse.json({
        success: true,
        message: "Verification email dispatched if an email provider is configured.",
      });
    }

    const rawToken = parsed.data.token;
    if (!rawToken) {
      return NextResponse.json({ error: "Verification token is required" }, { status: 400 });
    }

    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const { db } = await import("@/db");
    const { emailVerificationTokens, users } = await import("@/db/schema");
    const { and, eq, gt, isNull } = await import("drizzle-orm");

    const now = new Date();
    const result = await db.transaction(async (tx) => {
      const [record] = await tx
        .select()
        .from(emailVerificationTokens)
        .where(
          and(
            eq(emailVerificationTokens.tokenHash, tokenHash),
            isNull(emailVerificationTokens.usedAt),
            gt(emailVerificationTokens.expiresAt, now)
          )
        );

      if (!record) return null;

      await tx
        .update(emailVerificationTokens)
        .set({ usedAt: now })
        .where(eq(emailVerificationTokens.id, record.id));

      await tx
        .update(users)
        .set({ emailVerified: now, updatedAt: now })
        .where(eq(users.id, record.userId));

      return record;
    });

    if (!result) {
      return NextResponse.json(
        { error: "Verification link is invalid or has expired." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Email address verified successfully!",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to verify email right now." },
      { status: 500 }
    );
  }
}
