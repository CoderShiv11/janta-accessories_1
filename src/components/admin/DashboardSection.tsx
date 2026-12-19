"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  BadgeCheck,
  BarChart3,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  MapPin,
  MousePointerClick,
  Palette,
  Plus,
  RefreshCw,
  Store,
} from "lucide-react";
import { AdminTab, AnalyticsData, LinkItem, ShopProfile } from "@/types";
import { PlatformIcon } from "@/lib/platforms";
import { SafeImage } from "@/components/ui/SafeImage";
import { ShopDirectoryPanel } from "./ShopDirectoryPanel";

interface DashboardSectionProps {
  profile: ShopProfile;
  shops?: ShopProfile[];
  clicksByShop?: Record<string, number>;
  isPlatformOwner?: boolean;
  onSelectShop?: (shopId: string) => void;
  onToggleShopStatus?: (shopId: string, isPublished: boolean) => Promise<void>;
  onDeleteShop?: (shopId: string) => Promise<void>;
  links: LinkItem[];
  analytics: AnalyticsData;
  analyticsError?: string;
  onRefreshAnalytics?: () => Promise<void>;
  refreshingAnalytics?: boolean;
  onNavigate: (tab: AdminTab) => void;
  onOpenNewLink: () => void;
}

export function DashboardSection({
  profile,
  shops = [],
  clicksByShop,
  isPlatformOwner = false,
  onSelectShop,
  onToggleShopStatus,
  onDeleteShop,
  links,
  analytics,
  analyticsError,
  onRefreshAnalytics,
  refreshingAnalytics = false,
  onNavigate,
  onOpenNewLink,
}: DashboardSectionProps) {
  const totalLinks = links.length;
  const activeLinks = links.filter((l) => l.enabled).length;
  const disabledLinks = totalLinks - activeLinks;

  const linksWithClicks = links
    .map((link) => ({
      ...link,
      clicks: analytics.clicksByLink[link.id] ?? 0,
    }))
    .sort((a, b) => b.clicks - a.clicks);

  const mostClicked =
    linksWithClicks.length > 0 && linksWithClicks[0].clicks > 0
      ? linksWithClicks[0]
      : null;

  const maxClicks = Math.max(1, ...linksWithClicks.map((l) => l.clicks));

  const publicPath = profile.username ? `/${profile.username}` : "/";

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <SafeImage
              src={profile.profileImage}
              alt={profile.shopName}
              className="h-full w-full object-cover"
              fallbackText={profile.shopName}
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-xl font-bold text-slate-900">
                {profile.shopName}
              </h2>
              {profile.verifiedBadge && (
                <BadgeCheck className="h-5 w-5 text-indigo-600" />
              )}
              {!profile.isPublished && (
                <span className="ml-2 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                  Suspended / Off
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500">{profile.tagline}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenNewLink}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Link</span>
          </button>
          <Link
            href={publicPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <span>Public Page</span>
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Multi-Tenant Shop Management (Platform Owner) */}
      {isPlatformOwner &&
        shops.length > 0 &&
        onSelectShop &&
        onToggleShopStatus &&
        onDeleteShop && (
          <ShopDirectoryPanel
            shops={shops}
            clicksByShop={clicksByShop}
            activeShopId={profile.id}
            isPlatformOwner={isPlatformOwner}
            onSelectShop={onSelectShop}
            onEditShop={() => onNavigate("profile")}
            onToggleShopStatus={onToggleShopStatus}
            onDeleteShop={onDeleteShop}
          />
        )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Links
            </span>
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <Link2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{totalLinks}</p>
          <p className="mt-1 text-xs text-slate-500">Saved in PostgreSQL</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Links
            </span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <Eye className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{activeLinks}</p>
          <p className="mt-1 text-xs text-slate-500">Live on public page</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Disabled Links
            </span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
              <EyeOff className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{disabledLinks}</p>
          <p className="mt-1 text-xs text-slate-500">Hidden from visitors</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Clicks
            </span>
            <div className="rounded-xl bg-sky-50 p-2 text-sky-600">
              <MousePointerClick className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {analytics.totalClicks}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tracked across all visitors</p>
        </div>
      </div>

      {/* Quick Actions + Profile Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile Preview Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900">Profile Preview</h3>
              <button
                type="button"
                onClick={() => onNavigate("profile")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Edit Profile
              </button>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-slate-200">
                  <SafeImage
                    src={profile.profileImage}
                    alt={profile.shopName}
                    className="h-full w-full object-cover"
                    fallbackText={profile.shopName}
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900 text-sm">
                    {profile.shopName}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {profile.tagline}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                {profile.description}
              </p>
              <div className="mt-3 flex items-start gap-1.5 text-[11px] text-slate-500">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500 mt-0.5" />
                <span>{profile.address}</span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Quick Actions
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate("links")}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Link2 className="h-3.5 w-3.5 text-indigo-600" />
                <span>Manage Links</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("appearance")}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Palette className="h-3.5 w-3.5 text-indigo-600" />
                <span>Theme Studio</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("profile")}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Store className="h-3.5 w-3.5 text-indigo-600" />
                <span>Shop Info</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("preview")}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 text-indigo-600" />
                <span>Live Preview</span>
              </button>
            </div>
          </div>
        </div>

        {/* Supabase Analytics Breakdown */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-sky-50 p-2 text-sky-600">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Link Click Analytics
                </h3>
                <p className="text-xs text-slate-500">
                  Real-time click tracking stored in Supabase PostgreSQL
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              {onRefreshAnalytics && (
                <button
                  type="button"
                  disabled={refreshingAnalytics}
                  onClick={() => void onRefreshAnalytics()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${
                      refreshingAnalytics ? "animate-spin text-indigo-600" : ""
                    }`}
                  />
                  <span>{refreshingAnalytics ? "Refreshing..." : "Refresh"}</span>
                </button>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                <Activity className="h-3 w-3 text-emerald-600" />
                Supabase Live
              </span>
            </div>
          </div>

          {/* Most Popular Link Highlight */}
          {analyticsError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
            >
              <strong>Analytics error:</strong> {analyticsError}
            </div>
          )}

          <div className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Award className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                  Most Popular Link
                </p>
                {mostClicked ? (
                  <p className="truncate text-sm font-bold text-slate-900">
                    {mostClicked.title}{" "}
                    <span className="font-normal text-slate-500">
                      ({mostClicked.clicks}{" "}
                      {mostClicked.clicks === 1 ? "click" : "clicks"})
                    </span>
                  </p>
                ) : (
                  <p className="text-sm text-slate-600">
                    No visitor clicks recorded yet
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Individual Link Click Bars */}
          <div className="space-y-3 flex-1">
            {linksWithClicks.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Add links to start tracking visitor clicks.
              </p>
            ) : (
              linksWithClicks.map((link) => {
                const pct = Math.round((link.clicks / maxClicks) * 100);
                return (
                  <div key={link.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <PlatformIcon
                          platform={link.platform}
                          className="h-3.5 w-3.5 text-slate-500 shrink-0"
                        />
                        <span className="truncate font-semibold text-slate-800">
                          {link.title}
                        </span>
                        {!link.enabled && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                            Disabled
                          </span>
                        )}
                      </div>
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {link.clicks}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                        style={{
                          width: `${link.clicks === 0 ? 0 : Math.max(6, pct)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Recent Click Activity */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-bold text-slate-900">
              Recent Click Activity
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Last {Math.min(analytics.history.length, 15)} clicks
          </span>
        </div>

        {analytics.history.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center">
            <p className="text-sm font-medium text-slate-600">
              No click activity yet
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Visitor clicks on your shop&apos;s public page ({publicPath}) will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {analytics.history.slice(0, 15).map((evt) => (
              <div
                key={evt.id}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PlatformIcon
                    platform={evt.platform}
                    className="h-4 w-4 text-indigo-600 shrink-0"
                  />
                  <span className="truncate font-medium text-slate-800">
                    {evt.linkTitle}
                  </span>
                </div>
                <span className="text-xs text-slate-500 shrink-0 ml-4">
                  {new Date(evt.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
