import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import dbConnection from "@/lib/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import StoreLayout from "@/app/components/store/StoreLayout";
import ProductCard from "@/app/components/store/ProductCard";
import Icon from "@/app/components/Icon";
import { formatMoney, moneyToMinor } from "@/lib/sale-values.mjs";

async function getHomeData() {
  try {
    await dbConnection();
    const [products, categories, totalCount] = await Promise.all([
      Product.find({ status: "active" }).sort({ createdAt: -1 }).limit(8).lean(),
      Category.find({ status: "active" }).sort({ id: 1 }).limit(8).lean(),
      Product.countDocuments({ status: "active" }),
    ]);
    return {
      products: JSON.parse(JSON.stringify(products)),
      categories: JSON.parse(JSON.stringify(categories)),
      totalCount,
    };
  } catch {
    return { products: [], categories: [], totalCount: 0 };
  }
}

async function HomeContent() {
  await connection();
  const { products, categories, totalCount } = await getHomeData();
  const categoryById = new Map(categories.map((c) => [c.id, c.name]));
  const heroProduct = products[0];
  const heroImage = heroProduct && heroProduct.images && heroProduct.images[0];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, #34d399 1px, transparent 0)",
            backgroundSize: "26px 26px",
          }}
          aria-hidden="true"
        />
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-emerald-600/30 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Icon name="shield" size={14} /> Trusted hardware store
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Everything you need to <span className="text-emerald-400">build</span>, fix &amp; finish.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              From power tools and electrical fittings to plumbing and paint — genuine brands, honest prices and same-day local delivery. Shop online or visit us in store.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400">
                Shop Products <Icon name="arrow" size={16} />
              </Link>
              <Link href="/contact" className="inline-flex items-center gap-2 rounded-full border border-slate-600 px-6 py-3 text-sm font-bold text-white transition hover:border-emerald-400 hover:text-emerald-300">
                <Icon name="phone" size={16} /> Talk to an Expert
              </Link>
              <Link href="/login?next=%2Fcontact" className="inline-flex items-center gap-2 rounded-full border border-emerald-400/60 bg-emerald-400/10 px-6 py-3 text-sm font-bold text-emerald-200 transition hover:bg-emerald-400 hover:text-slate-950">
                <Icon name="people" size={16} /> Customer Login
              </Link>
            </div>
            <dl className="mt-10 flex flex-wrap gap-8">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Products in stock</dt>
                <dd className="mt-1 text-2xl font-extrabold text-white">{totalCount.toLocaleString()}+</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Categories</dt>
                <dd className="mt-1 text-2xl font-extrabold text-white">{categories.length || "10+"}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Customer rating</dt>
                <dd className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-white">
                  4.9 <Icon name="star" size={18} className="fill-emerald-400 text-emerald-400" />
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative hidden lg:block" aria-hidden="true">
            <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900 shadow-2xl">
              {heroImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={heroImage} alt={heroProduct.name} className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 text-slate-500">
                  <Icon name="truck" size={72} />
                  <p className="text-sm font-medium">Tools · Electrical · Plumbing · Paint</p>
                </div>
              )}
            </div>
            {heroProduct && (
              <div className="absolute -bottom-6 -left-6 flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-900 shadow-2xl">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Icon name="star" size={20} />
                </span>
                <div>
                  <p className="max-w-44 truncate text-sm font-bold">{heroProduct.name}</p>
                  <p className="text-xs font-semibold text-emerald-700">{formatMoney(moneyToMinor(heroProduct.price))} · In stock</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-600">Browse by category</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Shop by Department</h2>
          </div>
          <Link href="/products" className="hidden shrink-0 items-center gap-1.5 text-sm font-bold text-emerald-700 transition hover:text-emerald-500 sm:inline-flex">
            View all products <Icon name="arrow" size={16} />
          </Link>
        </div>
        {categories.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?cat=${encodeURIComponent(cat.id)}`}
                className="group flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-lg font-extrabold text-emerald-700 transition group-hover:bg-emerald-600 group-hover:text-white">
                  {String(cat.name || "?").charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-bold text-slate-900">{cat.name}</span>
                  <span className="block text-xs font-medium text-slate-500">{cat.id}</span>
                </span>
                <Icon name="arrow" size={16} className="ml-auto shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-600" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Icon name="category" size={40} className="mx-auto text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">Categories coming soon</p>
            <p className="mt-1 text-sm text-slate-500">Our full catalogue is being stocked. Check back shortly or browse all products.</p>
          </div>
        )}
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-600">Handpicked for you</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Featured Products</h2>
            </div>
            <Link href="/products" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-600">
              Shop all <Icon name="arrow" size={16} />
            </Link>
          </div>
          {products.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} categoryName={categoryById.get(product.cid)} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
              <Icon name="box" size={44} className="mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700">Products are being stocked</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">We are adding fresh inventory every day. Visit us in store or call — we will find what you need.</p>
              <Link href="/contact" className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700">
                <Icon name="phone" size={16} /> Contact the store
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* WHY US */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-600">Why Al Haroon Hardware</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Built on trust, stocked for pros</h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["shield", "Genuine Brands", "100% original tools and fittings from authorised distributors — no copies, ever."],
            ["truck", "Fast Local Delivery", "Order online before noon and get your material delivered the same day in town."],
            ["wallet", "Fair, Transparent Prices", "Wholesale rates for contractors and honest retail pricing for everyone."],
            ["people", "Expert Advice", "Our team has decades of hands-on experience — ask us anything before you buy."],
          ].map(([icon, title, text]) => (
            <div key={title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30">
                <Icon name={icon} size={24} />
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 px-8 py-12 text-white shadow-xl sm:px-12">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Need help finding the right tool?</h2>
              <p className="mt-2 max-w-lg text-emerald-50/90">Tell us your project and our experts will recommend the perfect product — usually within minutes.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/contact" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-emerald-700 shadow transition hover:bg-emerald-50">
                <Icon name="phone" size={16} /> Contact Us
              </Link>
              <Link href="/products" className="inline-flex items-center gap-2 rounded-full border border-white/60 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10">
                Browse Products <Icon name="arrow" size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" role="status" aria-label="Loading">
      <div className="animate-pulse space-y-6">
        <div className="h-10 w-2/3 rounded-xl bg-slate-200" />
        <div className="h-5 w-1/2 rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-6 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
              <div className="aspect-[4/3] bg-slate-200" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 rounded bg-slate-200" />
                <div className="h-4 w-1/3 rounded bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <StoreLayout>
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
    </StoreLayout>
  );
}
