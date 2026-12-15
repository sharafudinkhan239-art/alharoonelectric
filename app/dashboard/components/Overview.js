export default function Overview() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Al Haroon Hardware — Overview</h1>
        <p className="text-slate-600">
          The summary of your hardware business performance and key metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Total Products</h3>
          <p className="text-3xl font-bold text-slate-900">--</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Low Stock Items</h3>
          <p className="text-3xl font-bold text-slate-900">--</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Supplier Bills</h3>
          <p className="text-3xl font-bold text-slate-900">--</p>
        </div>
      </div>
    </div>
  );
}
