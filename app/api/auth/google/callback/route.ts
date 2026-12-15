import { NextRequest, NextResponse } from "next/server";
import {
  exchangeGoogleCode,
  getGoogleUserInfo,
  decodeOAuthState,
  getBaseUrl,
  OAUTH_STATE_COOKIE,
} from "@/lib/oauth";
import {
  createSessionToken,
  sanitizeInternalRedirect,
  setSessionCookie,
} from "@/lib/auth";
import { logSecurityEvent } from "@/lib/security-log";
import { getClientIp } from "@/lib/rate-limit";
import type { UserRole } from "@/types/user";

export const dynamic = "force-dynamic";

const DASHBOARD_ROUTES: Record<string, string> = {
  FARMER: "/farmer/dashboard",
  BUYER: "/buyer/dashboard",
  BULK_BUYER: "/bulk-buyer/dashboard",
  ADMIN: "/admin/dashboard",
};

export async function GET(request: NextRequest) {
  const baseUrl = getBaseUrl(request);
  const clientIp = getClientIp(request.headers);
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      new URL("/login?error=oauth_cancelled", baseUrl)
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      new URL("/login?error=invalid_oauth_response", baseUrl)
    );
  }

  // 1. Verify CSRF state: cryptographically verify HMAC signature
  const decodedState = await decodeOAuthState(state);
  if (!decodedState) {
    return NextResponse.redirect(
      new URL("/login?error=oauth_state_invalid", baseUrl)
    );
  }

  // 2. Also check state cookie if present
  const stateCookie = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (stateCookie) {
    const [cookieState, cookieNonce] = stateCookie.split(":");
    if (cookieState === state && cookieNonce !== decodedState.nonce) {
      return NextResponse.redirect(
        new URL("/login?error=oauth_state_mismatch", baseUrl)
      );
    }
  }

  try {
    // 3. Exchange authorization code for tokens
    const tokens = await exchangeGoogleCode(code, baseUrl);
    if (!tokens?.access_token) {
      return NextResponse.redirect(
        new URL("/login?error=token_exchange_failed", baseUrl)
      );
    }

    // 4. Fetch Google profile and require verified email
    const googleUser = await getGoogleUserInfo(tokens.access_token);
    if (!googleUser || !googleUser.email || !googleUser.email_verified) {
      return NextResponse.redirect(
        new URL("/login?error=email_not_verified", baseUrl)
      );
    }

    const normalizedEmail = googleUser.email.toLowerCase().trim();
    const allowedSelfRoles: UserRole[] = ["BUYER", "FARMER", "BULK_BUYER"];
    const targetRole: UserRole = allowedSelfRoles.includes(decodedState.role as UserRole)
      ? (decodedState.role as UserRole)
      : "BUYER";

    let finalUser: {
      id: string;
      email: string;
      name: string;
      role: UserRole;
      farmerId?: string;
    };

    try {
      const { db } = await import("@/db");
      const { users, farmers } = await import("@/db/schema");
      const { eq, or } = await import("drizzle-orm");

      const [existingUser] = await db
        .select()
        .from(users)
        .where(
          or(
            eq(users.googleId, googleUser.sub),
            eq(users.email, normalizedEmail)
          )
        );

      if (existingUser) {
        if (existingUser.status === "SUSPENDED") {
          return NextResponse.redirect(
            new URL("/login?error=account_suspended", baseUrl)
          );
        }

        const updates: Record<string, unknown> = {
          updatedAt: new Date(),
        };
        if (!existingUser.googleId) {
          updates.googleId = googleUser.sub;
          updates.authProvider = "google";
        }
        if (!existingUser.avatar && googleUser.picture) {
          updates.avatar = googleUser.picture;
        }
        if (!existingUser.emailVerified) {
          updates.emailVerified = new Date();
        }

        if (Object.keys(updates).length > 1) {
          await db
            .update(users)
            .set(updates)
            .where(eq(users.id, existingUser.id));
        }

        let farmerId: string | undefined;
        if (existingUser.role === "FARMER") {
          const [farmerProfile] = await db
            .select({ id: farmers.id })
            .from(farmers)
            .where(eq(farmers.userId, existingUser.id));
          farmerId = farmerProfile?.id;
        }

        finalUser = {
          id: existingUser.id,
          email: existingUser.email,
          name: existingUser.name,
          role: existingUser.role as UserRole,
          farmerId,
        };
      } else {
        const [created] = await db.transaction(async (tx) => {
          const [createdUser] = await tx
            .insert(users)
            .values({
              name: googleUser.name || "Google User",
              email: normalizedEmail,
              avatar: googleUser.picture || null,
              role: targetRole,
              googleId: googleUser.sub,
              authProvider: "google",
              status: "ACTIVE",
              emailVerified: new Date(),
            })
            .returning();

          let farmerId: string | undefined;
          if (targetRole === "FARMER") {
            const [createdFarmer] = await tx
              .insert(farmers)
              .values({
                userId: createdUser.id,
                farmName: `${createdUser.name}'s Farm`,
                address: "Location pending update",
                verified: false,
                verificationStatus: "PENDING",
              })
              .returning();
            farmerId = createdFarmer?.id;
          }

          return [{ user: createdUser, farmerId }];
        });

        finalUser = {
          id: created.user.id,
          email: created.user.email,
          name: created.user.name,
          role: targetRole,
          farmerId: created.farmerId,
        };
      }
    } catch {
      if (process.env.NODE_ENV === "production") {
        console.error("OAuth database error");
        return NextResponse.redirect(
          new URL("/login?error=oauth_processing_failed", baseUrl)
        );
      }
      finalUser = {
        id: `demo-google-${googleUser.sub}`,
        email: normalizedEmail,
        name: googleUser.name || "Google User",
        role: targetRole,
        farmerId: targetRole === "FARMER" ? "demo-farmer-1" : undefined,
      };
    }

    const token = await createSessionToken({
      userId: finalUser.id,
      email: finalUser.email,
      name: finalUser.name,
      role: finalUser.role,
      farmerId: finalUser.farmerId,
    });

    await logSecurityEvent({
      eventType: "LOGIN_SUCCESS",
      actorId: finalUser.id,
      ip: clientIp,
      details: "Google OAuth",
    });

    const defaultDest = DASHBOARD_ROUTES[finalUser.role] || "/buyer/dashboard";
    const destinationPath = sanitizeInternalRedirect(
      decodedState.returnTo,
      defaultDest
    );

    const response = NextResponse.redirect(new URL(destinationPath, baseUrl));
    setSessionCookie(response, token);

    response.cookies.set(OAUTH_STATE_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });

    return response;
  } catch {
    console.error("OAuth callback unhandled error");
    return NextResponse.redirect(
      new URL("/login?error=oauth_processing_failed", baseUrl)
    );
  }
}
