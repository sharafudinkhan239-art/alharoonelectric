"use client";

import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import Link from "next/link";
import SearchBox from "@/app/components/SearchBox";

export default function ContactsManager({ kind, singular, title }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: "", company: "", phone: "", email: "", address: "", notes: "", status: "active" });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", company: "", phone: "", email: "", address: "", notes: "", status: "active" });
  const [loading, setLoading] = useState(false);
  const [searchtxt, setSearchtxt] = useState("");
  const [editLoading, setEditLoading] = useState({});

  const fetchItems = useCallback(async () => {
    try {
      const res = await fetch(`/api/${kind}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setItems(data.data);
      } else {
        Swal.fire("Error", data.error || `Failed to load ${title.toLowerCase()}`, "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || `Failed to load ${title.toLowerCase()}`, "error");
    }
  }, [kind, title]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/${kind}`, { cache: "no-store" });
        const data = await res.json();
        if (!cancelled && data.success) {
          setItems(data.data);
        } else if (!cancelled) {
          Swal.fire("Error", data.error || `Failed to load ${title.toLowerCase()}`, "error");
        }
      } catch (err) {
        if (!cancelled) {
          Swal.fire("Error", err.message || `Failed to load ${title.toLowerCase()}`, "error");
        }
      }
    })();
    return () => { cancelled = true; };
  }, [kind, title]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire("Success", `${singular} added successfully`, "success");
        setForm({ name: "", company: "", phone: "", email: "", address: "", notes: "", status: "active" });
        fetchItems();
      } else {
        Swal.fire("Error", data.error || `Failed to add ${singular.toLowerCase()}`, "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || `Failed to add ${singular.toLowerCase()}`, "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(id) {
    setEditLoading({ [id]: true });
    try {
      const res = await fetch(`/api/${kind}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...editForm }),
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire("Success", `${singular} updated successfully`, "success");
        setEditingId(null);
        fetchItems();
      } else {
        Swal.fire("Error", data.error || `Failed to update ${singular.toLowerCase()}`, "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || `Failed to update ${singular.toLowerCase()}`, "error");
    } finally {
      setEditLoading({});
    }
  }

  async function handleDelete(id) {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: `You want to delete this ${singular.toLowerCase()}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;
    setEditLoading({ [id]: true });
    try {
      const res = await fetch(`/api/${kind}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire("Success", `${singular} deleted successfully`, "success");
        fetchItems();
      } else {
        Swal.fire("Error", data.error || `Failed to delete ${singular.toLowerCase()}`, "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || `Failed to delete ${singular.toLowerCase()}`, "error");
    } finally {
      setEditLoading({});
    }
  }

  function startEdit(item) {
    setEditingId(item._id);
    setEditForm({ ...item });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm({ name: "", company: "", phone: "", email: "", address: "", notes: "", status: "active" });
  }

  const filtered = items.filter((item) =>
    [item.name, item.company, item.phone, item.email].some((v) =>
      String(v || "").toLowerCase().includes(searchtxt.trim().toLowerCase())
    )
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-slate-600">Manage your {title.toLowerCase()}.</p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
        <h2 className="text-lg font-semibold mb-4 text-slate-900">Add {singular}</h2>
        <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
              <input
                type="text"
                className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={`Enter ${singular.toLowerCase()} name`}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Company</label>
              <input
                type="text"
                className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="Company name (optional)"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Phone number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Email address"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <textarea
              className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Address"
              rows={2}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Notes"
              rows={2}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
            <select
              className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 text-white py-2 rounded hover:bg-emerald-600 transition font-medium disabled:opacity-50"
          >
            {loading ? "Adding..." : `Add ${singular}`}
          </button>
        </form>
      </div>

      <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
        <h2 className="text-lg font-semibold mb-4 text-slate-900">{title} List</h2>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <SearchBox value={searchtxt} onChange={setSearchtxt} placeholder={`Search ${title.toLowerCase()} by name, company, phone or email...`} className="w-full max-w-md" />
          <p className="text-xs font-medium text-slate-500">{filtered.length} of {items.length} {title.toLowerCase()}</p>
        </div>
        {filtered.length === 0 ? (
          <p className="text-slate-500">No {title.toLowerCase()} found{searchtxt ? " for this search" : ""}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="p-3 text-sm font-semibold text-slate-700">Name</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Company</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Phone</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Email</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Status</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const isEditing = editingId === item._id;
                  if (isEditing) {
                    return (
                      <tr key={item._id} className="border-b border-slate-100">
                        <td className="p-3">
                          <input
                            type="text"
                            className="w-full border border-slate-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            className="w-full border border-slate-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            value={editForm.company}
                            onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            className="w-full border border-slate-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            value={editForm.phone}
                            onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="email"
                            className="w-full border border-slate-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            value={editForm.email}
                            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                          />
                        </td>
                        <td className="p-3">
                          <select
                            className="border border-slate-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            value={editForm.status}
                            onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>
                        </td>
                        <td className="p-3 space-y-1">
                          <button
                            onClick={() => handleUpdate(item._id)}
                            disabled={editLoading[item._id]}
                            className="w-full bg-green-600 text-white py-1 px-2 rounded text-sm hover:bg-green-700 transition disabled:opacity-50"
                          >
                            {editLoading[item._id] ? "Saving..." : "Save"}
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="w-full bg-slate-500 text-white py-1 px-2 rounded text-sm hover:bg-slate-600 transition"
                          >
                            Cancel
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={item._id} className="border-b border-slate-100">
                      <td className="p-3 text-sm text-slate-700 font-medium">{item.name}</td>
                      <td className="p-3 text-sm text-slate-600">{item.company || "—"}</td>
                      <td className="p-3 text-sm text-slate-600">{item.phone || "—"}</td>
                      <td className="p-3 text-sm text-slate-600">{item.email || "—"}</td>
                      <td className="p-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            item.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="p-3 space-y-1">
                        <div className="flex gap-2">
                          <button
                            onClick={() => startEdit(item)}
                            className="bg-emerald-600 text-white py-1 px-2 rounded text-sm hover:bg-emerald-700 transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(item._id)}
                            disabled={editLoading[item._id]}
                            className="bg-red-600 text-white py-1 px-2 rounded text-sm hover:bg-red-700 transition disabled:opacity-50"
                          >
                            {editLoading[item._id] ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
