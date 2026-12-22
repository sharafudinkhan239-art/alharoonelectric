"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import AuthLayout from "@/app/components/AuthLayout";

function safeNext(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const [step, setStep] = useState("credentials"); // "credentials" | "otp"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok && data.otpRequired) {
        setNotice(data.message || "");
        setStep("otp");
        setCooldown(30);
        setCode("");
      } else if (res.ok) {
        // Staff / admin sign in directly without OTP
        const isStaff = data.role === "admin" || data.role === "staff";
        const target = isStaff ? "/dashboard" : safeNext(nextParam) || "/";
        router.push(target);
        router.refresh();
      } else {
        setError(data.error || "Login failed");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });

      const data = await res.json();

      if (res.ok) {
        const isStaff = data.role === "admin" || data.role === "staff";
        const target = isStaff ? "/dashboard" : safeNext(nextParam) || "/";
        router.push(target);
        router.refresh();
      } else {
        setError(data.error || "Verification failed");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError("");
    setNotice("");
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(data.message || "A new code has been sent.");
        setCooldown(30);
      } else {
        setError(data.error || "Could not resend the code");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      title={step === "otp" ? "Enter your code" : "Welcome back"}
      description={
        step === "otp"
          ? `We sent a 6-digit code to ${email}. It expires in 10 minutes.`
          : nextParam && nextParam.startsWith("/contact")
            ? "Sign in to send us a message without verification."
            : "Enter your details to get back to your workspace."
      }
    >
      {error && (
        <div role="alert" className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">
          {error}
        </div>
      )}
      {notice && step === "otp" && (
        <div role="status" className="mb-4 p-3 rounded bg-emerald-50 text-emerald-800 text-sm border border-emerald-100">
          {notice}
        </div>
      )}

      {step === "credentials" ? (
        <>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                required
                autoComplete="email"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                autoComplete="current-password"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white py-2 rounded hover:bg-emerald-600 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-4 text-sm text-center text-slate-500">
            Don&apos;t have an account?{" "}
            <Link href={nextParam ? `/register?next=${encodeURIComponent(nextParam)}` : "/register"} className="text-slate-900 font-medium hover:underline">
              Register
            </Link>
          </p>
        </>
      ) : (
        <>
          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label htmlFor="otp" className="block text-sm font-medium text-slate-700 mb-1">
                Verification code
              </label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                className="w-full border border-slate-300 rounded px-3 py-2 text-center text-lg tracking-[0.5em] font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full bg-slate-900 text-white py-2 rounded hover:bg-emerald-600 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep("credentials");
                setCode("");
                setError("");
                setNotice("");
              }}
              className="text-slate-500 hover:text-slate-900 hover:underline"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              className="text-slate-900 font-medium hover:underline disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed"
            >
              {resending ? "Sending..." : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </>
      )}
    </AuthLayout>
  );
}

export default function Login() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-slate-500" role="status">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
