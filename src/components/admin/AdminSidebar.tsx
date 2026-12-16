"use client";

import React from "react";
import Link from "next/link";
import {
  ExternalLink,
  Eye,
  LayoutDashboard,
  Link2,
  Loader2,
  LogOut,
  Palette,
  Settings,
  Store,
  X,
} from "lucide-react";
import { AdminTab, ShopProfile } from "@/types";
import { SafeImage } from "@/components/ui/SafeImage";

interface AdminSidebarProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  profile: ShopProfile;
  adminEmail?: string;
  activeLinksCount: number;
  onLogout: () => void;
  loggingOut?: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "profile", label: "Shop Profile", icon: Store },
  { id: "links", label: "Manage Links", icon: Link2 },
  { id: "appearance", label: "Theme Studio", icon: Palette },
  { id: "preview", label: "Live View", icon: Eye },
  { id: "settings", label: "Settings", icon: Settings },
];

export function AdminSidebar({
  activeTab,
  onSelectTab,
  profile,
  adminEmail,
  activeLinksCount,
  onLogout,
  loggingOut = false,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col bg-white text-slate-900 border-r border-slate-200 shadow-sm">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-6 py-8 border-b border-slate-100">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
            <SafeImage
              src={profile.profileImage}
              alt={profile.shopName}
              className="h-full w-full object-cover"
              fallbackText={profile.shopName}
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900 tracking-tight">
              {profile.shopName || "Janta Accessories"}
            </p>
            <p className="truncate text-[10px] font-semibold text-slate-400 uppercase tracking-widest" title={adminEmail}>
              {adminEmail ? adminEmail.split('@')[0] : "Admin"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1.5 px-4 py-8 overflow-y-auto">
        <p className="px-3 mb-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          Management
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-md px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 cursor-pointer ${
                isActive
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? "text-white" : "text-slate-400"
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {item.id === "links" && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-tight ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {activeLinksCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="border-t border-slate-100 p-4 space-y-2">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition-all shadow-sm"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>View Store Front</span>
        </Link>
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-md px-3.5 py-2.5 text-xs font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
        >
          {loggingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
          <span>{loggingOut ? "Signing Out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl transition-transform animate-in slide-in-from-left duration-300">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}
