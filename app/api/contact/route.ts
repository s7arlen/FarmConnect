import { NextRequest, NextResponse } from "next/server";
import { contactSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyBotProtection } from "@/lib/bot-protection";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { sendTransactionalEmail } from "@/lib/email";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function GET(request: NextRequest) {
  const session = await getVerifiedSession(request);
  const { authorized, error } = requireRole(session, ["ADMIN"]);
  if (!authorized || !session) {
    return NextResponse.json({ error }, { status: 403 });
  }

  try {
    const { db } = await import("@/db");
    const { contactMessages } = await import("@/db/schema");
    const { desc } = await import("drizzle-orm");

    const rows = await db
      .select()
      .from(contactMessages)
      .orderBy(desc(contactMessages.createdAt))
      .limit(50);

    return NextResponse.json({ messages: rows });
  } catch {
    return NextResponse.json({ messages: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`contact_ip_${clientIp}`, 5, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many messages sent. Please try again later." },
        { status: 429 }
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
        { error: botCheck.error || "Bot verification failed." },
        { status: 400 }
      );
    }

    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact form input." },
        { status: 400 }
      );
    }

    const { name, email, message } = parsed.data;

    try {
      const { db } = await import("@/db");
      const { contactMessages } = await import("@/db/schema");

      await db.insert(contactMessages).values({
        name,
        email,
        message,
        status: "NEW",
      });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Unable to record your message right now. Please try again." },
          { status: 503 }
        );
      }
    }

    const supportEmail = process.env.SUPPORT_EMAIL?.trim();
    if (supportEmail) {
      const safeName = escapeHtml(name);
      const safeEmail = escapeHtml(email);
      const safeMessage = escapeHtml(message).replaceAll("\n", "<br/>");
      await sendTransactionalEmail({
        to: supportEmail,
        subject: `[FarmConnect Contact] ${name}`,
        text: `From: ${name} <${email}>\n\n${message}`,
        html: `<p><strong>From:</strong> ${safeName} (${safeEmail})</p><p>${safeMessage}</p>`,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Thank you for reaching out. Our team will respond shortly.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to send message right now." },
      { status: 500 }
    );
  }
}
