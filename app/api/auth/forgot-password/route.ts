import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyBotProtection } from "@/lib/bot-protection";
import { logSecurityEvent } from "@/lib/security-log";
import { sendTransactionalEmail } from "@/lib/email";
import { getBaseUrl } from "@/lib/oauth";

const forgotSchema = z.object({
  email: z.string().email("Please provide a valid email address."),
  website: z.string().max(200).optional(),
  turnstileToken: z.string().max(4096).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const body = await request.json();

    const botCheck = await verifyBotProtection({
      turnstileToken: body?.turnstileToken,
      honeypot: body?.website,
      remoteIp: clientIp,
    });
    if (!botCheck.ok) {
      return NextResponse.json(
        { error: botCheck.error || "Verification failed." },
        { status: 400 }
      );
    }

    const result = forgotSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0]?.message || "Invalid email address." },
        { status: 400 }
      );
    }

    const normalizedEmail = result.data.email.toLowerCase().trim();

    const [ipLimit, acctLimit] = await Promise.all([
      checkRateLimit(`forgot_ip_${clientIp}`, 5, 15 * 60 * 1000),
      checkRateLimit(`forgot_acct_${normalizedEmail}`, 3, 15 * 60 * 1000),
    ]);

    if (!ipLimit.allowed || !acctLimit.allowed) {
      return NextResponse.json(
        { error: "Too many password reset requests. Please try again later." },
        { status: 429 }
      );
    }

    try {
      const { db } = await import("@/db");
      const { users, passwordResetTokens } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [user] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, normalizedEmail));

      if (user) {
        // Generate single-use 32-byte token (30-minute expiry), store only SHA-256 hash
        const rawToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = crypto
          .createHash("sha256")
          .update(rawToken)
          .digest("hex");

        await db.insert(passwordResetTokens).values({
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        });

        const baseUrl = getBaseUrl(request);
        const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;
        await sendTransactionalEmail({
          to: normalizedEmail,
          subject: "Reset your FarmConnect password",
          text: `Reset your FarmConnect password using this link (valid for 30 minutes): ${resetUrl}`,
          html: `<p>You requested a password reset for your FarmConnect account.</p><p><a href="${resetUrl}">Reset Password</a> (valid for 30 minutes)</p>`,
        });

        await logSecurityEvent({
          eventType: "PASSWORD_RESET_REQUESTED",
          actorId: user.id,
          ip: clientIp,
        });
      }
    } catch {
      if (process.env.NODE_ENV === "production") {
        console.error("Password reset token persistence failed");
      }
    }

    // Uniform generic message regardless of email existence (prevents user enumeration)
    return NextResponse.json({
      success: true,
      message:
        "If an account with that email exists, password reset instructions have been sent.",
    });
  } catch {
    console.error("Forgot password error");
    return NextResponse.json(
      { error: "Unable to process password reset request. Please try again later." },
      { status: 500 }
    );
  }
}
