"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import Icon from "@/app/components/Icon";

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString();
}

function MessagesContent() {
  const searchParams = useSearchParams();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [customer, setCustomer] = useState(searchParams.get("customer") || "");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/messages", { cache: "no-store" });
      const data = await res.json();
      if (data.success) setMessages(data.data);
      else Swal.fire("Error", data.error || "Failed to load messages", "error");
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to load messages", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/messages", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (data.success) setMessages(data.data);
        else Swal.fire("Error", data.error || "Failed to load messages", "error");
      } catch (err) {
        if (!cancelled) Swal.fire("Error", err.message || "Failed to load messages", "error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  function refresh() {
    setLoading(true);
    load();
  }

  const visible = customer ? messages.filter((m) => (m.email || "").toLowerCase() === customer.toLowerCase()) : messages;
  const selected = visible.find((m) => m._id === selectedId) || null;

  async function openMessage(msg) {
    setSelectedId(msg._id);
    setReply("");
    if (msg.status === "unread") {
      try {
        const res = await fetch("/api/messages", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: msg._id, status: "read" }),
        });
        const data = await res.json();
        if (data.success) {
          setMessages((prev) => prev.map((m) => (m._id === msg._id ? data.data : m)));
        }
      } catch {
        // Marking as read is non-critical.
      }
    }
  }

  async function handleReply(e) {
    e.preventDefault();
    if (!selected || reply.trim().length < 2) return;
    setSending(true);
    try {
      const res = await fetch(`/api/messages/${selected._id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: reply.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setMessages((prev) => prev.map((m) => (m._id === selected._id ? data.data : m)));
        setReply("");
        Swal.fire("Sent", "Reply customer ko bhej diya gaya hai.", "success");
      } else {
        Swal.fire("Error", data.error || "Reply send nahi hua", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Reply send nahi hua", "error");
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(msg) {
    const confirm = await Swal.fire({
      title: "Delete message?",
      text: `${msg.name} ka message permanently delete ho jayega.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#dc2626",
    });
    if (!confirm.isConfirmed) return;
    try {
      const res = await fetch(`/api/messages?id=${msg._id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setMessages((prev) => prev.filter((m) => m._id !== msg._id));
        if (selectedId === msg._id) setSelectedId(null);
      } else {
        Swal.fire("Error", data.error || "Delete failed", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Delete failed", "error");
    }
  }

  const unread = visible.filter((m) => m.status === "unread").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Messages</h1>
          <p className="mt-1 text-sm text-slate-500">Customer contact form se aane wale messages aur unke replies.</p>
        </div>
        <div className="flex items-center gap-3">
          {customer && (
            <button type="button" onClick={() => { setCustomer(""); setSelectedId(null); }} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200 hover:border-emerald-500">
              Filter: {customer} ✕
            </button>
          )}
          {unread > 0 && (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">{unread} unread</span>
          )}
          <button type="button" onClick={refresh} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700">
            Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Loading messages...</p>
          ) : visible.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">Abhi koi message nahi aaya.</p>
          ) : (
            <ul className="space-y-2">
              {visible.map((msg) => {
                const active = msg._id === selectedId;
                return (
                  <li key={msg._id}>
                    <button
                      type="button"
                      onClick={() => openMessage(msg)}
                      className={`w-full rounded-2xl border p-4 text-left transition ${active ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:border-emerald-300 hover:bg-slate-50"
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold text-slate-900">{msg.name}</span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${msg.status === "unread" ? "bg-emerald-600 text-white" : msg.status === "replied" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"
                          }`}>
                          {msg.status}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm text-slate-600">{msg.subject || "Website enquiry"}</p>
                      <p className="mt-1 truncate text-xs text-slate-400">{msg.email} · {formatDate(msg.createdAt)}</p>
                      {msg.userId && (
                        <span className="mt-1.5 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">Customer account</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
          {!selected ? (
            <p className="py-16 text-center text-sm text-slate-500">Message select karein usse read aur reply karne ke liye.</p>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{selected.subject || "Website enquiry"}</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    <span className="font-semibold text-slate-700">{selected.name}</span> · {selected.email}
                    {selected.phone ? ` · ${selected.phone}` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{formatDate(selected.createdAt)}{selected.userId ? " · Logged-in customer" : " · Guest"}</p>
                </div>
                <button type="button" onClick={() => handleDelete(selected)} className="rounded-full border border-slate-200 p-2 text-slate-400 transition hover:border-red-300 hover:text-red-600" aria-label="Delete message">
                  <Icon name="trash" size={16} />
                </button>
              </div>

              <div className="whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-sm text-slate-800">{selected.message}</div>

              <div className="space-y-2">
                <a href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject || "Website enquiry"}`)}`} className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline">
                  <Icon name="mail" size={15} /> Open in email app
                </a>
                {selected.userId && (
                  <a href={`/dashboard/messages?customer=${encodeURIComponent(selected.email)}`} className="ml-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:underline">
                    <Icon name="people" size={15} /> This customer&apos;s messages
                  </a>
                )}
              </div>

              {selected.replies?.length > 0 && (
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <h3 className="text-sm font-bold text-slate-700">Your replies</h3>
                  {selected.replies.map((r, i) => (
                    <div key={i} className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-slate-800">
                      <p className="whitespace-pre-wrap">{r.body}</p>
                      <p className="mt-1 text-xs text-slate-500">{formatDate(r.sentAt)}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleReply} className="space-y-3 border-t border-slate-200 pt-4">
                <label htmlFor="reply-body" className="block text-sm font-bold text-slate-700">Reply to {selected.name}</label>
                <textarea
                  id="reply-body"
                  rows={4}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Apna reply likhein..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  required
                />
                <button type="submit" disabled={sending || reply.trim().length < 2} className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
                  <Icon name="mail" size={15} /> {sending ? "Sending..." : "Send Reply"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center p-10 text-slate-500" role="status">Loading messages...</div>}>
      <MessagesContent />
    </Suspense>
  );
}
