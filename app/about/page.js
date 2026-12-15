import Link from "next/link";
import StoreLayout from "@/app/components/store/StoreLayout";
import Icon from "@/app/components/Icon";

export const metadata = { title: "About Us" };

export default function AboutPage() {
  return (
    <StoreLayout>
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #34d399 1px, transparent 0)", backgroundSize: "26px 26px" }}
          aria-hidden="true"
        />
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-600/30 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">About Al Haroon Hardware</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Built by a family that knows hardware inside out.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
            What started as a small neighbourhood shop is now the go-to destination for contractors, electricians, plumbers and DIYers across the city — without ever losing the personal touch.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Our Story</h2>
            <div className="mt-4 space-y-4 leading-relaxed text-slate-600">
              <p>
                Al Haroon Hardware began with a simple promise: sell only genuine products, at fair prices, with honest advice. We stock power tools, electrical fittings, plumbing supplies, paints and finishing materials from authorised distributors — so every product on our shelves is guaranteed original.
              </p>
              <p>
                Contractors rely on us for bulk orders and consistent supply. Homeowners rely on us for guidance — the right drill bit, the right wire gauge, the right sealant for the job. Either way, you leave the store knowing you bought the correct thing.
              </p>
              <p>
                Today our full catalogue is also available online. Browse, add to cart, and we will deliver to your doorstep — usually the same day within the city.
              </p>
            </div>
            <dl className="mt-8 grid grid-cols-3 gap-6">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <dd className="text-2xl font-extrabold text-emerald-700">20+</dd>
                <dt className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Years serving</dt>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <dd className="text-2xl font-extrabold text-emerald-700">15k+</dd>
                <dt className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Happy customers</dt>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <dd className="text-2xl font-extrabold text-emerald-700">100%</dd>
                <dt className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Genuine stock</dt>
              </div>
            </dl>
          </div>

          <div className="grid gap-5">
            {[
              ["shield", "Genuine, Guaranteed", "Every product is sourced from authorised distributors and backed by warranty where applicable."],
              ["wallet", "Wholesale & Retail", "Contractor rates for bulk orders, transparent pricing for everyone else. No hidden charges."],
              ["truck", "Same-Day Local Delivery", "Order online or by phone before noon and your material reaches your site the same day."],
              ["people", "Advice You Can Trust", "Our staff has decades of hands-on experience. If we wouldn't use it ourselves, we won't sell it to you."],
            ].map(([icon, title, text]) => (
              <div key={title} className="flex gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30">
                  <Icon name={icon} size={24} />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 px-8 py-12 text-white shadow-xl sm:px-12">
          <div className="absolute -left-10 -bottom-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Have a project in mind?</h2>
              <p className="mt-2 max-w-lg text-emerald-50/90">Browse our catalogue or talk to our team — we will help you pick the right material at the right price.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/products" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-emerald-700 shadow transition hover:bg-emerald-50">
                Shop Products <Icon name="arrow" size={16} />
              </Link>
              <Link href="/contact" className="inline-flex items-center gap-2 rounded-full border border-white/60 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10">
                <Icon name="phone" size={16} /> Contact Us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </StoreLayout>
  );
}
