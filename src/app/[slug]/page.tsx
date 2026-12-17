import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PLATFORM_BRANDING } from "@/lib/branding";
import { getPublicShopBySlug } from "@/lib/supabase-data";
import { PublicPageClient } from "@/components/public/PublicPageClient";

export const dynamic = "force-dynamic";

interface ShopPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ShopPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicShopBySlug(slug);

  if (result.status !== "ok") {
    return {
      title: `Shop Not Found | ${PLATFORM_BRANDING.name}`,
    };
  }

  return {
    title: result.profile.tagline
      ? `${result.profile.shopName} | ${result.profile.tagline}`
      : result.profile.shopName,
    description:
      result.profile.description ||
      `${result.profile.shopName} — powered by ${PLATFORM_BRANDING.name}.`,
  };
}

export default async function ShopPublicPage({ params }: ShopPageProps) {
  const { slug } = await params;
  const result = await getPublicShopBySlug(slug);

  if (result.status === "not_found") {
    notFound();
  }

  if (result.status !== "ok") {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-7 text-center shadow-2xl space-y-3">
          <h1 className="text-lg font-bold text-white">
            {PLATFORM_BRANDING.name}
          </h1>
          <p className="text-sm text-rose-300 leading-relaxed">
            {result.error}
          </p>
          <Link
            href="/"
            className="inline-block pt-2 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
          >
            Back to {PLATFORM_BRANDING.name}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PublicPageClient
      profile={result.profile}
      links={result.links}
      appearance={result.appearance}
    />
  );
}
