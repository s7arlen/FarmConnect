import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validations";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyBotProtection } from "@/lib/bot-protection";
import { logSecurityEvent } from "@/lib/security-log";
import { sendTransactionalEmail } from "@/lib/email";
import { getBaseUrl } from "@/lib/oauth";
import crypto from "crypto";
import bcrypt from "bcryptjs";

const DEV_DEMO_USERS: Record<
  string,
  { id: string; name: string; email: string; role: string; passwordHash: string }
> = {};

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`register_ip_${clientIp}`, 5, 15 * 60 * 1000);

    if (!rateLimit.allowed) {
      const retryAfterSec = Math.max(1, Math.ceil((rateLimit.resetTime - Date.now()) / 1000));
      const waitMinutes = Math.max(1, Math.ceil(retryAfterSec / 60));
      return NextResponse.json(
        {
          error: `Too many registration attempts. Please wait ${waitMinutes} minute(s).`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfterSec) },
        }
      );
    }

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

    const result = registerSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid registration input", details: result.error.flatten() },
        { status: 400 }
      );
    }

    const { name, email, password, phone, role } = result.data;
    const normalizedEmail = email.toLowerCase().trim();
    const passwordHash = await bcrypt.hash(password, 12);

    try {
      const { db } = await import("@/db");
      const { users, farmers, emailVerificationTokens } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [existingDbUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, normalizedEmail));

      if (existingDbUser) {
        // Generic response prevents email enumeration while blocking duplicate signup
        return NextResponse.json(
          {
            error:
              "Unable to complete registration with these details. Please sign in or reset your password.",
          },
          { status: 400 }
        );
      }

      const [createdUser] = await db.transaction(async (tx) => {
        const [insertedUser] = await tx
          .insert(users)
          .values({
            name,
            email: normalizedEmail,
            phone: phone || null,
            passwordHash,
            role: role as "BUYER" | "FARMER" | "BULK_BUYER",
          })
          .returning();

        let createdFarmerId: string | undefined;
        if (role === "FARMER") {
          const [createdFarmer] = await tx
            .insert(farmers)
            .values({
              userId: insertedUser.id,
              farmName: `${name}'s Farm`,
              address: "Location pending update",
              verified: false,
              verificationStatus: "PENDING",
            })
            .returning();
          createdFarmerId = createdFarmer?.id;
        }

        return [{ user: insertedUser, farmerId: createdFarmerId }];
      });

      const token = await createSessionToken({
        userId: createdUser.user.id,
        email: createdUser.user.email,
        role: createdUser.user.role as import("@/types/user").UserRole,
        name: createdUser.user.name,
        farmerId: createdUser.farmerId,
      });

      const rawVerifyToken = crypto.randomBytes(32).toString("hex");
      const verifyTokenHash = crypto
        .createHash("sha256")
        .update(rawVerifyToken)
        .digest("hex");

      await db.insert(emailVerificationTokens).values({
        userId: createdUser.user.id,
        tokenHash: verifyTokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      const baseUrl = getBaseUrl(request);
      const verifyUrl = `${baseUrl}/verify?token=${rawVerifyToken}`;
      const safeName = createdUser.user.name
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
      await sendTransactionalEmail({
        to: normalizedEmail,
        subject: "Verify your FarmConnect email",
        text: `Welcome to FarmConnect! Verify your email address: ${verifyUrl}`,
        html: `<p>Welcome to FarmConnect, ${safeName}!</p><p><a href="${verifyUrl}">Verify Email Address</a></p>`,
      });

      await logSecurityEvent({
        eventType: "REGISTER_SUCCESS",
        actorId: createdUser.user.id,
        ip: clientIp,
      });

      const response = NextResponse.json({
        user: {
          id: createdUser.user.id,
          name: createdUser.user.name,
          email: createdUser.user.email,
          role: createdUser.user.role,
          farmerId: createdUser.farmerId,
        },
      });

      return setSessionCookie(response, token);
    } catch {
      if (process.env.NODE_ENV === "production") {
        console.error("Database unavailable during registration");
        return NextResponse.json(
          { error: "Registration service temporarily unavailable." },
          { status: 503 }
        );
      }
    }

    // Local development fallback only
    const existingUser = Object.values(DEV_DEMO_USERS).find(
      (u) => u.email === normalizedEmail
    );
    if (existingUser) {
      return NextResponse.json(
        {
          error:
            "Unable to complete registration with these details. Please sign in or reset your password.",
        },
        { status: 400 }
      );
    }

    const userId = `demo-user-${Date.now()}`;
    const demoFarmerId = role === "FARMER" ? `demo-farmer-${userId}` : undefined;

    DEV_DEMO_USERS[userId] = {
      id: userId,
      name,
      email: normalizedEmail,
      role,
      passwordHash,
    };

    const token = await createSessionToken({
      userId,
      email: normalizedEmail,
      role: role as import("@/types/user").UserRole,
      name,
      farmerId: demoFarmerId,
    });

    const response = NextResponse.json({
      user: { id: userId, name, email: normalizedEmail, role, farmerId: demoFarmerId },
    });

    return setSessionCookie(response, token);
  } catch {
    console.error("Registration error");
    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}
