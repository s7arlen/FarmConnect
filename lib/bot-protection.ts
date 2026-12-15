/**
 * Verifies honeypot field and optional Cloudflare Turnstile token on public forms.
 * When TURNSTILE_SECRET_KEY is configured, a valid Turnstile token is mandatory.
 */
export async function verifyBotProtection(options: {
  turnstileToken?: string | null;
  honeypot?: string | null;
  remoteIp?: string;
}): Promise<{ ok: boolean; error?: string }> {
  // Reject automated bots that fill hidden honeypot inputs
  if (options.honeypot && options.honeypot.trim().length > 0) {
    return { ok: false, error: "Bot verification failed." };
  }

  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) {
    return { ok: true };
  }

  const token = options.turnstileToken?.trim();
  if (!token) {
    return { ok: false, error: "Please complete the human verification challenge." };
  }

  try {
    const formData = new URLSearchParams();
    formData.set("secret", secretKey);
    formData.set("response", token);
    if (options.remoteIp) {
      formData.set("remoteip", options.remoteIp);
    }

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
    });

    if (!res.ok) {
      return { ok: false, error: "Verification service unavailable. Please try again." };
    }

    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return { ok: false, error: "Human verification failed. Please retry." };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "Verification failed. Please try again." };
  }
}
