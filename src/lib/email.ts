/**
 * Transactional email. With RESEND_API_KEY set, mail goes out through Resend's
 * HTTP API. Without it (local development) the message, including any links,
 * is printed to the terminal so sign-up and password reset still work.
 */
type Email = { to: string; subject: string; text: string; html?: string };

export async function sendEmail({ to, subject, text, html }: Email): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(
      `\n──── ChopNow email (not sent: RESEND_API_KEY unset) ────\nTo: ${to}\nSubject: ${subject}\n\n${text}\n────────────────────────────────────────────────\n`,
    );
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "ChopNow <onboarding@resend.dev>",
      to,
      subject,
      text,
      html: html ?? text.replace(/\n/g, "<br>"),
    }),
  });
  if (!res.ok) {
    throw new Error(`Email send failed (${res.status}): ${await res.text()}`);
  }
}
