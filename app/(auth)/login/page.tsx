"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authApi } from "@/lib/api/auth";
import { isApiError } from "@/lib/api/client";
import { Alert } from "@/components/ui/Alert";
import { TicketCard, TicketPerforation } from "@/components/ui/TicketCard";
import { useAuth } from "@/hooks/useAuth";

/** Only same-origin paths are honoured, so ?next= can't bounce to another site. */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function LoginForm() {
  const router = useRouter();
  const { refresh } = useAuth();
  const searchParams = useSearchParams();
  const justRegistered = searchParams.get("registered") === "true";
  const next = safeNext(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setFormError("");
    setIsSubmitting(true);

    try {
      await authApi.login({ email, password });
      await refresh();
      router.replace(next);
      router.refresh();
    } catch (err) {
      if (isApiError(err) && err.status === 400 && err.details) {
        setFieldErrors(err.details);
      } else if (isApiError(err) && err.status === 401) {
        setFormError("Invalid email or password.");
      } else {
        setFormError("Something went wrong. Please try again.");
      }
      setIsSubmitting(false);
    }
  }

  return (
    <TicketCard className="w-full max-w-md">
      <div className="px-7 pt-7 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Sign in to TAYO</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Access your boarding passes, seat holds, and trip bookings.
        </p>

        {justRegistered && (
          <Alert tone="success" className="mt-5">
            Account created. Sign in to continue.
          </Alert>
        )}

        {formError && <Alert className="mt-5">{formError}</Alert>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="label">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="passenger@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              className="input"
            />
            {fieldErrors.email && (
              <p id="email-error" className="mt-1.5 text-xs font-medium text-urgent-dark">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
              className="input"
            />
            {fieldErrors.password && (
              <p id="password-error" className="mt-1.5 text-xs font-medium text-urgent-dark">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary mt-2 w-full">
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>

      <TicketPerforation />

      <div className="px-7 py-4 text-center text-sm text-ink-secondary">
        New passenger?{" "}
        <Link
          href={`/register${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-signal hover:text-signal-hover"
        >
          Create an account
        </Link>
      </div>
    </TicketCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
