"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TurnstileWidget } from "@/components/shared/TurnstileWidget";
import { toast } from "sonner";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Please enter your name (at least 2 characters).");
      return;
    }
    if (message.trim().length < 10) {
      toast.error("Please enter a message of at least 10 characters.");
      return;
    }
    if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken) {
      toast.error("Please complete the human verification challenge.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, website, turnstileToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to send message.");
        setTurnstileResetKey((k) => k + 1);
        return;
      }
      toast.success(data.message || "Message sent!");
      setName("");
      setEmail("");
      setMessage("");
      setTurnstileResetKey((k) => k + 1);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="sr-only"
      />
      <Input
        label="Your name"
        placeholder="Full name"
        minLength={2}
        maxLength={100}
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <Input
        label="Email"
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Textarea
        label="Message"
        placeholder="How can we help you?"
        rows={5}
        minLength={10}
        maxLength={2000}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        required
      />
      <TurnstileWidget
        onTokenChange={setTurnstileToken}
        resetKey={turnstileResetKey}
      />
      <Button type="submit" disabled={sending} className="w-full">
        {sending ? "Sending..." : "Send Message"}
      </Button>
    </form>
  );
}
