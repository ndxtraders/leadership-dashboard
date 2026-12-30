import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { magicLinks } from "@/db/schema";
import { generateMagicToken, hashToken } from "@/lib/auth";
import { sendEmail } from "@/lib/email";

const RequestSchema = z.object({
  email: z.string().email("Please enter a valid work email address."),
});

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured yet. Add your Neon connection string in .env.local." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const rawToken = generateMagicToken();
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    const db = getDb();
    await db.insert(magicLinks).values({
      email,
      tokenHash,
      expiresAt,
    });

    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      request.headers.get("origin") ||
      "http://localhost:3000";
    const verifyUrl = `${origin.replace(/\/$/, "")}/api/auth/verify?token=${encodeURIComponent(rawToken)}`;

    const mailResult = await sendEmail({
      to: email,
      subject: "Your WeeklyRhythm sign-in link",
      text: [
        "Hi there,",
        "",
        "Click the link below to sign in to your Leadership Dashboard (expires in 15 minutes):",
        verifyUrl,
        "",
        "If you didn't request this link, you can safely ignore this email.",
      ].join("\n"),
    });

    return NextResponse.json({
      ok: true,
      message: "Check your email for a one-click sign-in link.",
      ...("devMode" in mailResult && mailResult.devMode && process.env.NODE_ENV !== "production"
        ? { devMagicLink: verifyUrl }
        : {}),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not send sign-in link" },
      { status: 500 }
    );
  }
}
