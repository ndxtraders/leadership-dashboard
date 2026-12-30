import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.EMAIL_FROM || "WeeklyRhythm <onboarding@resend.dev>";

export async function sendEmail({
  to,
  subject,
  text,
}: {
  to: string;
  subject: string;
  text: string;
}) {
  if (!resend) {
    console.log("[DEV EMAIL PREVIEW]", { to, subject, text });
    return { devMode: true };
  }
  return resend.emails.send({
    from: FROM,
    to,
    subject,
    text,
  });
}
