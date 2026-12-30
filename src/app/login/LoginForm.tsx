"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, Mail, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";

interface LoginFormProps {
  dbConfigured: boolean;
  errorCode?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  missing_token: "Your sign-in link was missing a token. Request a fresh link below.",
  invalid_or_expired: "That sign-in link has expired or was already used. Request a new one below.",
  db_not_configured: "Neon DATABASE_URL is not configured yet. Add it in .env.local to enable live sign-in.",
};

export default function LoginForm({ dbConfigured, errorCode }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(errorCode ? ERROR_MESSAGES[errorCode] || "Please try signing in again." : "");
  const [sentMessage, setSentMessage] = useState("");
  const [devLink, setDevLink] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSentMessage("");
    setDevLink("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send sign-in link.");
      } else {
        setSentMessage(data.message || "Check your email for a one-click sign-in link.");
        if (data.devMagicLink) setDevLink(data.devMagicLink);
      }
    } catch {
      setError("Network error while sending sign-in link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">WeeklyRhythm</h1>
            <p className="text-xs text-slate-500">Small Business Leadership Dashboard</p>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-slate-900">Sign in without a password</h2>
          <p className="text-sm text-slate-500 mt-1">
            Enter your work email and we&apos;ll send a one-click magic link that takes you straight to your team&apos;s weekly scorecard.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {sentMessage ? (
          <div className="space-y-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="flex items-start gap-2 text-xs text-emerald-900 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{sentMessage}</span>
            </div>
            {devLink && (
              <div className="pt-2 border-t border-emerald-200/80 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                  Local Dev Mode (No RESEND_API_KEY set)
                </p>
                <a
                  href={devLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                >
                  Open Magic Link Now <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@yourcompany.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !dbConfigured}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              <span>{loading ? "Sending link..." : "Email Me a Sign-In Link"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {!dbConfigured && (
          <div className="pt-3 border-t border-slate-100 text-center space-y-2">
            <p className="text-xs text-slate-500">
              Neon <code className="bg-slate-100 px-1 py-0.5 rounded">DATABASE_URL</code> is not set yet.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Continue in Interactive Demo Mode <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
