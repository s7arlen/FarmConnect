import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/lib/validations";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/security-log";
import type { UserRole } from "@/types/user";

// Non-admin demo accounts for local development ONLY (never active in production)
const DEV_DEMO_ACCOUNTS: Array<{
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  farmerId?: string;
}> = [
  {
    id: "demo-buyer-1",
    name: "Demo Buyer",
    email: "buyer@demo.com",
    password: "Demo@1234",
    role: "BUYER",
  },
  {
    id: "demo-farmer-user-1",
    name: "Joseph D'Souza",
    email: "farmer@demo.com",
    password: "Demo@1234",
    role: "FARMER",
    farmerId: "demo-farmer-1",
  },
  {
    id: "demo-bulk-1",
    name: "Grand Hotel",
    email: "bulk@demo.com",
    password: "Demo@1234",
    role: "BULK_BUYER",
  },
];

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const body = await request.json();
    const result = loginSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 400 }
      );
    }

    const { email, password } = result.data;
    const normalizedInput = email.toLowerCase().trim();

    // Enforce both per-IP and per-account rate limits (shared PostgreSQL store)
    const [ipLimit, accountLimit] = await Promise.all([
      checkRateLimit(`login_ip_${clientIp}`, 15, 15 * 60 * 1000),
      checkRateLimit(`login_acct_${normalizedInput}`, 5, 15 * 60 * 1000),
    ]);

    if (!ipLimit.allowed || !accountLimit.allowed) {
      const resetTime = !accountLimit.allowed ? accountLimit.resetTime : ipLimit.resetTime;
      const retryAfterSec = Math.max(1, Math.ceil((resetTime - Date.now()) / 1000));
      const waitMinutes = Math.max(1, Math.ceil(retryAfterSec / 60));

      await logSecurityEvent({
        eventType: "RATE_LIMIT_EXCEEDED",
        ip: clientIp,
        details: "Login rate limit exceeded",
      });

      return NextResponse.json(
        {
          error: `Too many login attempts. Please wait ${waitMinutes} minute(s) before trying again.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfterSec) },
        }
      );
    }

    try {
      const { db } = await import("@/db");
      const { users, farmers } = await import("@/db/schema");
      const { eq, or } = await import("drizzle-orm");
      const bcrypt = await import("bcryptjs");

      const [user] = await db
        .select()
        .from(users)
        .where(or(eq(users.email, normalizedInput), eq(users.phone, email.trim())));

      if (user) {
        if (!user.passwordHash) {
          await logSecurityEvent({
            eventType: "LOGIN_FAILED",
            actorId: user.id,
            ip: clientIp,
            details: "OAuth-only account password login attempt",
          });
          return NextResponse.json(
            {
              error:
                "This account was created with Google Sign-in. Please log in using Google.",
            },
            { status: 400 }
          );
        }

        const valid = await bcrypt.default.compare(password, user.passwordHash);
        if (!valid) {
          await logSecurityEvent({
            eventType: "LOGIN_FAILED",
            actorId: user.id,
            ip: clientIp,
            details: "Invalid password",
          });
          return NextResponse.json(
            { error: "Incorrect email or password." },
            { status: 401 }
          );
        }

        if (user.status === "SUSPENDED") {
          await logSecurityEvent({
            eventType: "LOGIN_FAILED",
            actorId: user.id,
            ip: clientIp,
            details: "Suspended account login attempt",
          });
          return NextResponse.json(
            { error: "Your account has been suspended." },
            { status: 403 }
          );
        }

        let farmerId: string | undefined;
        if (user.role === "FARMER") {
          const [farmer] = await db
            .select({ id: farmers.id })
            .from(farmers)
            .where(eq(farmers.userId, user.id));
          farmerId = farmer?.id;
        }

        const token = await createSessionToken({
          userId: user.id,
          email: user.email,
          role: user.role as UserRole,
          name: user.name,
          farmerId,
        });

        await logSecurityEvent({
          eventType: "LOGIN_SUCCESS",
          actorId: user.id,
          ip: clientIp,
        });

        const response = NextResponse.json({
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar || undefined,
            farmerId,
          },
        });

        return setSessionCookie(response, token);
      }
    } catch (dbErr) {
      if (process.env.NODE_ENV === "production") {
        console.error("Database unavailable during login");
        return NextResponse.json(
          { error: "Authentication service temporarily unavailable." },
          { status: 503 }
        );
      }
      // In local development only, continue to dev demo check
      void dbErr;
    }

    // Demo accounts are strictly disallowed in production
    if (process.env.NODE_ENV !== "production") {
      const demoUser = DEV_DEMO_ACCOUNTS.find(
        (u) =>
          (u.email.toLowerCase() === normalizedInput ||
            (normalizedInput === "9876543210" && u.role === "BUYER") ||
            (normalizedInput === "9448200001" && u.role === "FARMER")) &&
          u.password === password
      );

      if (demoUser) {
        const token = await createSessionToken({
          userId: demoUser.id,
          email: demoUser.email,
          role: demoUser.role,
          name: demoUser.name,
          farmerId: demoUser.farmerId,
        });

        const response = NextResponse.json({
          user: {
            id: demoUser.id,
            name: demoUser.name,
            email: demoUser.email,
            role: demoUser.role,
          },
        });

        return setSessionCookie(response, token);
      }
    }

    await logSecurityEvent({
      eventType: "LOGIN_FAILED",
      ip: clientIp,
      details: "Unknown account or wrong password",
    });

    return NextResponse.json(
      { error: "Incorrect email or password." },
      { status: 401 }
    );
  } catch {
    console.error("Login error");
    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
