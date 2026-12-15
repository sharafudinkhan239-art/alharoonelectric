"use client";

import { useState } from "react";
import StoreLayout from "@/app/components/store/StoreLayout";
import Icon from "@/app/components/Icon";

const PHONE = "+92 300 1234567";
const EMAIL = "sales@alharoonhardware.com";
const ADDRESS = "Main Bazaar Road, Your City, Pakistan";
const HOURS = "Mon–Sat · 9:00 AM – 8:00 PM";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", phone: "", subject: "Product enquiry", message: "" });

  function handleSubmit(e) {
    e.preventDefault();
    const subject = encodeURIComponent(form.subject || "Website enquiry");
    const body = encodeURIComponent(
      `Name: ${form.name}\nPhone: ${form.phone}\n\n${form.message}`
    );
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
  }

  const cards = [
    ["phone", "Call Us", PHONE, `tel:${PHONE.replace(/\s/g, "")}`],
    ["mail", "Email", EMAIL, `mailto:${EMAIL}`],
    ["pin", "Visit Store", ADDRESS, "https://maps.google.com/?q=hardware+store"],
    ["clock", "Opening Hours", HOURS, null],
  ];

  return (
    <StoreLayout>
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

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3 sm:p-8">
            <h2 className="text-xl font-extrabold text-slate-900">Send us a message</h2>
            <p className="mt-1 text-sm text-slate-500">Submitting opens your email app with the message pre-filled — just press send.</p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className="mb-1.5 block text-sm font-semibold text-slate-700">Your name</label>
                  <input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="c-phone" className="mb-1.5 block text-sm font-semibold text-slate-700">Phone</label>
                  <input id="c-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="03xx xxxxxxx" className={inputClass} />
                </div>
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
              <div>
                <label htmlFor="c-message" className="mb-1.5 block text-sm font-semibold text-slate-700">Message</label>
                <textarea id="c-message" required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us what you need..." className={inputClass} />
              </div>
              <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700">
                <Icon name="mail" size={16} /> Send Message
              </button>
            </form>
          </div>
        </div>
      </section>
    </StoreLayout>
  );
}
