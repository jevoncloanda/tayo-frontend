"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authApi } from "@/lib/api/auth";
import { isApiError } from "@/lib/api/client";
import { Alert } from "@/components/ui/Alert";

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

function validate(name: string, email: string, password: string) {
  const errors: Record<string, string> = {};
  if (!name.trim()) errors.name = "Name is required";
  // Mirrors the backend's rule rather than trying to out-guess it; the server
  // remains the authority and its per-field errors overwrite these.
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
      // 400 carries per-field validation; 409 means the email is taken.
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
      placeholder: "Jevon Loanda",
      value: name,
      set: setName,
    },
    {
      id: "email",
      label: "Email",
      type: "email",
      autoComplete: "email",
      placeholder: "you@email.com",
      value: email,
      set: setEmail,
    },
    {
      id: "password",
      label: "Password",
      type: "password",
      autoComplete: "new-password",
      placeholder: "Min. 8 characters",
      value: password,
      set: setPassword,
    },
  ];

  return (
    <div className="card w-full max-w-md p-8">
      <div className="mb-6 text-center">
        <h1 className="text-xl font-bold text-fg">Create your account</h1>
        <p className="mt-1 text-sm text-fg-muted">Book your next trip with TAYO.</p>
      </div>

      {formError && <Alert className="mb-5">{formError}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
              <p id={`${field.id}-error`} className="mt-1.5 text-sm text-red-300">
                {fieldErrors[field.id]}
              </p>
            )}
          </div>
        ))}

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-fg-muted">
        Already have an account?{" "}
        <Link
          href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-medium text-brand hover:text-brand-hover"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
