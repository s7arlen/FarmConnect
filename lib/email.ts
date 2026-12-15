/**
 * Transactional email helper.
 * Uses Resend HTTP API when RESEND_API_KEY is configured.
 * In development without an email key, logs delivery metadata (never tokens in production).
 */

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ sent: boolean; provider: "resend" | "none" }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || "FarmConnect <onboarding@resend.dev>";

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[EMAIL_DEV_SKIP] to=${params.to} subject="${params.subject}"`);
    }
    return { sent: false, provider: "none" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    return { sent: res.ok, provider: "resend" };
  } catch {
    return { sent: false, provider: "resend" };
  }
}
