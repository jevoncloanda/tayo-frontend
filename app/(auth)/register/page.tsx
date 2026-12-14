"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authApi } from "@/lib/api/auth";
import { isApiError } from "@/lib/api/client";
import { Alert } from "@/components/ui/Alert";
import { TicketCard, TicketPerforation } from "@/components/ui/TicketCard";

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

function validate(name: string, email: string, password: string) {
  const errors: Record<string, string> = {};
  if (!name.trim()) errors.name = "Full name is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address";
  if (password.length < 8) errors.password = "Password must be at least 8 characters";
  return errors;
}

function RegisterForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    const clientErrors = validate(name, email, password);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await authApi.register({ name, email, password });
      const query = new URLSearchParams({ registered: "true" });
      if (next) query.set("next", next);
      router.replace(`/login?${query}`);
    } catch (err) {
      if (isApiError(err) && (err.status === 400 || err.status === 409) && err.details) {
        setFieldErrors(err.details);
      } else if (isApiError(err) && err.status === 409) {
        setFieldErrors({ email: "An account with this email already exists" });
      } else {
        setFormError("Something went wrong. Please try again.");
      }
      setIsSubmitting(false);
    }
  }

  const fields = [
    {
      id: "name",
      label: "Full name",
      type: "text",
      autoComplete: "name",
      placeholder: "Passenger full name",
      value: name,
      set: setName,
    },
    {
      id: "email",
      label: "Email address",
      type: "email",
      autoComplete: "email",
      placeholder: "passenger@example.com",
      value: email,
      set: setEmail,
    },
    {
      id: "password",
      label: "Password",
      type: "password",
      autoComplete: "new-password",
      placeholder: "Minimum 8 characters",
      value: password,
      set: setPassword,
    },
  ];

  return (
    <TicketCard className="w-full max-w-md">
      <div className="px-7 pt-7 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Create your account</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Reserve seats, hold fares, and store digital boarding passes.
        </p>

        {formError && <Alert className="mt-5">{formError}</Alert>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {fields.map((field) => (
            <div key={field.id}>
              <label htmlFor={field.id} className="label">
                {field.label}
              </label>
              <input
                id={field.id}
                type={field.type}
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                value={field.value}
                onChange={(e) => field.set(e.target.value)}
                aria-invalid={Boolean(fieldErrors[field.id])}
                aria-describedby={fieldErrors[field.id] ? `${field.id}-error` : undefined}
                className="input"
              />
              {fieldErrors[field.id] && (
                <p id={`${field.id}-error`} className="mt-1.5 text-xs font-medium text-urgent-dark">
                  {fieldErrors[field.id]}
                </p>
              )}
            </div>
          ))}

          <button type="submit" disabled={isSubmitting} className="btn-primary mt-2 w-full">
            {isSubmitting ? "Creating account…" : "Create account"}
          </button>
        </form>
      </div>

      <TicketPerforation />

      <div className="px-7 py-4 text-center text-sm text-ink-secondary">
        Already registered?{" "}
        <Link
          href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-signal hover:text-signal-hover"
        >
          Sign in
        </Link>
      </div>
    </TicketCard>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
