import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WeeklyRhythm — Small Business Leadership Dashboard",
  description:
    "Plain-English weekly KPI scorecard, 90-day priorities, and 60-minute weekly sync for small business leadership teams.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
