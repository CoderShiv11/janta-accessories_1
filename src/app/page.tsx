import React from "react";
import { getPublicShopData } from "@/lib/supabase-data";
import { PublicPageClient } from "@/components/public/PublicPageClient";

export const dynamic = "force-dynamic";

export default async function PublicLandingPage() {
  const result = await getPublicShopData();

  if (result.status === "ok") {
    return (
      <PublicPageClient
        profile={result.profile}
        links={result.links}
        appearance={result.appearance}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-7 text-center shadow-2xl space-y-3">
        <h1 className="text-xl font-bold text-white">Janta Accessories</h1>
        {result.status === "unconfigured" && (
          <p className="text-sm text-amber-300 leading-relaxed">
            {result.error}
          </p>
        )}
        {result.status === "empty" && (
          <p className="text-sm text-slate-400 leading-relaxed">
            This storefront is not published yet. Sign in at{" "}
            <span className="font-mono text-slate-200">/admin</span> or run the
            seed SQL migration to publish Janta Accessories.
          </p>
        )}
        {result.status === "error" && (
          <p className="text-sm text-rose-300 leading-relaxed">
            Unable to load shop page right now ({result.error}).
          </p>
        )}
        <p className="pt-4 text-xs text-slate-500">
          Powered by otosolutions.in.
        </p>
      </div>
    </div>
  );
}
