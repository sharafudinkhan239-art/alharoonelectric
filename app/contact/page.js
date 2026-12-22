"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StoreLayout from "@/app/components/store/StoreLayout";
import Icon from "@/app/components/Icon";

const PHONE = "+92 300 1234567";
const EMAIL = "sales@alharoonhardware.com";
const ADDRESS = "Main Bazaar Road, Your City, Pakistan";
const HOURS = "Mon–Sat · 9:00 AM – 8:00 PM";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40";

export default function ContactPage() {
  return (
    <StoreLayout>
      <ContactContent />
    </StoreLayout>
  );
}

function ContactContent() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "Product enquiry", message: "" });
  const [step, setStep] = useState("form"); // "form" | "otp" | "sent"
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [user, setUser] = useState(null); // logged-in customer (not shown for staff)
  const [myMessages, setMyMessages] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        const current = data.user && data.user.userId !== "admin" && data.user.role !== "staff" ? data.user : null;
        if (cancelled) return;
        setUser(current);
        if (current) {
          setForm((f) => ({ ...f, name: current.name || "", email: current.email || "" }));
          const mRes = await fetch("/api/contact", { cache: "no-store" });
          const mData = await mRes.json();
          if (!cancelled && mData.success) setMyMessages(mData.data || []);
        }
      } catch {
        // Guest mode if the check fails.
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, email: form.email.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Message bhejne mein masla hua");
      if (data.otpRequired) {
        setStep("otp");
        setCode("");
      } else {
        setStep("sent");
        if (user) loadMyMessages();
      }
    } catch (err) {
      setError(err.message || "Message bhejne mein masla hua");
    } finally {
      setBusy(false);
    }
  }

  async function loadMyMessages() {
    try {
      const res = await fetch("/api/contact", { cache: "no-store" });
      const data = await res.json();
      if (data.success) setMyMessages(data.data || []);
    } catch {
      // Non-critical.
    }
  }

  async function handleVerify(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, email: form.email.trim(), code }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Verification failed");
      setStep("sent");
    } catch (err) {
      setError(err.message || "Verification failed");
    } finally {
      setBusy(false);
    }
  }

  const cards = [
    ["phone", "Call Us", PHONE, `tel:${PHONE.replace(/\s/g, "")}`],
    ["mail", "Email", EMAIL, `mailto:${EMAIL}`],
    ["pin", "Visit Store", ADDRESS, "https://maps.google.com/?q=hardware+store"],
    ["clock", "Opening Hours", HOURS, null],
  ];

  return (
    <>
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">We reply fast</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Contact Us</h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Questions about a product, a bulk order, or a project? Reach out — a real person from our team will respond.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            {cards.map(([icon, title, value, href]) => {
              const inner = (
                <>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30">
                    <Icon name={icon} size={22} />
                  </span>
                  <span>
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">{title}</span>
                    <span className="mt-1 block font-bold text-slate-900">{value}</span>
                  </span>
                </>
              );
              const cls = "flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg";
              return href ? (
                <a key={title} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={cls}>{inner}</a>
              ) : (
                <div key={title} className={cls}>{inner}</div>
              );
            })}
            <div className="rounded-3xl bg-slate-950 p-6 text-white">
              <h3 className="font-bold">Contractor &amp; bulk orders</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Running a site? Call us for wholesale rates, credit accounts and scheduled deliveries.
              </p>
              <a href={`tel:${PHONE.replace(/\s/g, "")}`} className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-bold transition hover:bg-emerald-400">
                <Icon name="phone" size={16} /> {PHONE}
              </a>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-3">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              {step === "sent" ? (
                <div className="py-10 text-center">
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <Icon name="check" size={32} />
                  </span>
                  <h2 className="mt-4 text-xl font-extrabold text-slate-900">Message sent!</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    Shukriya {form.name}! Aapka message hum tak pahunch gaya hai. Hum jald hi <span className="font-semibold">{form.email}</span> par reply karenge.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("form");
                      setForm({ name: user?.name || "", email: user?.email || "", phone: "", subject: "Product enquiry", message: "" });
                    }}
                    className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700"
                  >
                    Send another message
                  </button>
                </div>
              ) : step === "otp" ? (
                <>
                  <h2 className="text-xl font-extrabold text-slate-900">Verify your email</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Hum ne <span className="font-semibold text-slate-800">{form.email}</span> par 6-digit code bheja hai. Message bhejne ke liye code enter karein.
                  </p>
                  {error && (
                    <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 border border-red-100">{error}</div>
                  )}
                  <form onSubmit={handleVerify} className="mt-6 space-y-5">
                    <div>
                      <label htmlFor="c-otp" className="mb-1.5 block text-sm font-semibold text-slate-700">Verification code</label>
                      <input
                        id="c-otp"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        required
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="000000"
                        className={`${inputClass} text-center text-lg font-semibold tracking-[0.5em]`}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button type="submit" disabled={busy || code.length !== 6} className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
                        <Icon name="check" size={16} /> {busy ? "Verifying..." : "Verify & Send Message"}
                      </button>
                      <button type="button" onClick={() => { setStep("form"); setError(""); setCode(""); }} className="text-sm font-semibold text-slate-500 transition hover:text-slate-900">
                        Back
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900">Send us a message</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {user
                          ? "Aap logged-in hain — message seedha bhej diya jayega (koi OTP nahi)."
                          : "Aapka message seedha hamare dashboard par pahunchega. Verification ke liye email par code bheja jayega."}
                      </p>
                    </div>
                    {user ? (
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                        <Icon name="check" size={13} /> Logged in as {user.name || user.email}
                      </span>
                    ) : (
                      <Link href="/login?next=%2Fcontact" className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 transition hover:border-emerald-500">
                        Customer Login
                      </Link>
                    )}
                  </div>
                  {error && (
                    <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 border border-red-100">{error}</div>
                  )}
                  <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label htmlFor="c-name" className="mb-1.5 block text-sm font-semibold text-slate-700">Your name</label>
                        <input id="c-name" required readOnly={!!user} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className={`${inputClass} ${user ? "bg-slate-50 text-slate-600" : ""}`} />
                      </div>
                      <div>
                        <label htmlFor="c-email" className="mb-1.5 block text-sm font-semibold text-slate-700">Email</label>
                        <input id="c-email" type="email" required readOnly={!!user} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className={`${inputClass} ${user ? "bg-slate-50 text-slate-600" : ""}`} />
                      </div>
                      <div>
                        <label htmlFor="c-phone" className="mb-1.5 block text-sm font-semibold text-slate-700">Phone</label>
                        <input id="c-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="03xx xxxxxxx" className={inputClass} />
                      </div>
                      <div>
                        <label htmlFor="c-subject" className="mb-1.5 block text-sm font-semibold text-slate-700">Subject</label>
                        <select id="c-subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputClass}>
                          <option>Product enquiry</option>
                          <option>Bulk / contractor order</option>
                          <option>Order support</option>
                          <option>Feedback</option>
                          <option>Other</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="c-message" className="mb-1.5 block text-sm font-semibold text-slate-700">Message</label>
                      <textarea id="c-message" required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us what you need..." className={inputClass} />
                    </div>
                    <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
                      <Icon name="mail" size={16} /> {busy ? (user ? "Sending..." : "Sending code...") : "Send Message"}
                    </button>
                    {!user && (
                      <p className="text-xs text-slate-500">
                        Already have an account?{" "}
                        <Link href="/login?next=%2Fcontact" className="font-semibold text-emerald-700 hover:underline">Login karein</Link> — phir bina OTP message bhej sakte hain.
                      </p>
                    )}
                  </form>
                </>
              )}
            </div>

            {user && myMessages.length > 0 && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <h3 className="text-lg font-extrabold text-slate-900">Your messages</h3>
                <p className="mt-1 text-sm text-slate-500">Aapke bheje gaye messages aur hamare replies.</p>
                <ul className="mt-5 space-y-4">
                  {myMessages.map((m) => (
                    <li key={m._id} className="rounded-2xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{m.subject}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          m.status === "replied" ? "bg-emerald-100 text-emerald-700" : m.status === "read" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"
                        }`}>
                          {m.status === "replied" ? "Replied" : m.status}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{m.message}</p>
                      {m.replies?.length > 0 && (
                        <div className="mt-3 space-y-2 border-l-4 border-emerald-500 pl-3">
                          {m.replies.map((r, i) => (
                            <div key={i}>
                              <p className="text-xs font-bold text-emerald-700">Al Haroon Hardware reply:</p>
                              <p className="whitespace-pre-wrap text-sm text-slate-800">{r.body}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
