export function purchaseRequest(input, init) {
  const controller = init && init.signal ? new AbortController() : null;
  const options = { ...init, signal: controller ? controller.signal : init?.signal };
  return fetch(input, options).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status, data });
    return data;
  });
}

export const fieldClass = "w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500";

export const buttonClass = "w-full bg-slate-900 text-white py-2 rounded hover:bg-emerald-600 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed";
