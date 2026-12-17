import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  MapPin,
  ShieldCheck,
  Store,
} from "lucide-react";
import { PLATFORM_BRANDING } from "@/lib/branding";
import { getPublishedShops } from "@/lib/supabase-data";
import { SafeImage } from "@/components/ui/SafeImage";

export const dynamic = "force-dynamic";

export default async function PlatformHomePage() {
  const result = await getPublishedShops();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden">
      <div className="pointer-events-none absolute -top-48 left-1/2 -translate-x-1/2 h-[28rem] w-[28rem] rounded-full bg-indigo-600/15 blur-3xl" />

      {/* Platform Navigation Header */}
      <header className="relative z-10 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
              <SafeImage
                src={PLATFORM_BRANDING.logoPath}
                alt={PLATFORM_BRANDING.name}
                className="h-full w-full object-cover"
                fallbackText="OS"
              />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight text-white">
                {PLATFORM_BRANDING.name}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-widest text-sky-400">
                {PLATFORM_BRANDING.identity}
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-indigo-500 hover:text-white transition-colors"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
            <span>Admin Console</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
            {PLATFORM_BRANDING.identity}
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            {PLATFORM_BRANDING.tagline}
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            {PLATFORM_BRANDING.name} powers independent digital storefronts and
            smart link pages for local businesses—each with its own profile,
            branding, links, and administrator.
          </p>
        </div>

        {/* Shops Directory / Neutral States */}
        <section className="mt-10">
          {result.status === "unconfigured" && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-200">
              {result.error}
            </div>
          )}

          {result.status === "error" && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
              Unable to load published shops right now ({result.error}).
            </div>
          )}

          {result.status === "ok" && result.shops.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/50 p-10 sm:p-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-slate-400">
                <Store className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-white">
                No shops published yet
              </h2>
              <p className="mt-2 mx-auto max-w-md text-sm text-slate-400 leading-relaxed">
                Sign in to the {PLATFORM_BRANDING.name} Admin Console to create
                your first shop, assign its independent administrator, and
                publish its smart page.
              </p>
              <Link
                href="/admin"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
              >
                <span>Open Admin Console</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {result.status === "ok" && result.shops.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  Published Shops ({result.shops.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {result.shops.map((shop) => (
                  <Link
                    key={shop.id}
                    href={`/${shop.username}`}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5 hover:border-indigo-500/60 hover:bg-slate-900 transition-all"
                  >
                    <div>
                      <div className="flex items-center gap-3.5">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-700 bg-slate-800">
                          <SafeImage
                            src={
                              shop.profileImage ||
                              PLATFORM_BRANDING.defaultShopImagePath
                            }
                            alt={shop.shopName}
                            className="h-full w-full object-cover"
                            fallbackText={shop.shopName || "SH"}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="truncate text-base font-bold text-white group-hover:text-indigo-300 transition-colors">
                              {shop.shopName}
                            </h3>
                            {shop.verifiedBadge && (
                              <BadgeCheck className="h-4 w-4 shrink-0 text-sky-400" />
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-400">
                            /{shop.username}
                          </p>
                        </div>
                      </div>

                      {shop.tagline && (
                        <p className="mt-3 text-xs font-medium text-sky-300 line-clamp-1">
                          {shop.tagline}
                        </p>
                      )}

                      {shop.description && (
                        <p className="mt-2 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          {shop.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1 truncate pr-2">
                        {shop.address ? (
                          <>
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                            <span className="truncate">{shop.address}</span>
                          </>
                        ) : (
                          <span>{shop.category || "Smart Storefront"}</span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-400 shrink-0">
                        <span>Visit</span>
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Platform Footer */}
      <footer className="relative z-10 border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        <p>
          {PLATFORM_BRANDING.name} — {PLATFORM_BRANDING.identity} ·{" "}
          {PLATFORM_BRANDING.tagline}
        </p>
      </footer>
    </div>
  );
}
