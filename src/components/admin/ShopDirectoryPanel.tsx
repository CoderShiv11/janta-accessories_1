"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  ExternalLink,
  MousePointerClick,
  Pencil,
  Power,
  Trash2,
} from "lucide-react";
import { ShopProfile } from "@/types";
import { PLATFORM_BRANDING } from "@/lib/branding";
import { SafeImage } from "@/components/ui/SafeImage";
import { Switch } from "@/components/ui/Switch";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface ShopDirectoryPanelProps {
  shops: ShopProfile[];
  clicksByShop?: Record<string, number>;
  activeShopId: string;
  isPlatformOwner: boolean;
  onSelectShop: (shopId: string) => void;
  onEditShop?: (shopId: string) => void;
  onToggleShopStatus: (shopId: string, isPublished: boolean) => Promise<void>;
  onDeleteShop: (shopId: string) => Promise<void>;
  title?: string;
  subtitle?: string;
}

export function ShopDirectoryPanel({
  shops,
  clicksByShop,
  activeShopId,
  isPlatformOwner,
  onSelectShop,
  onEditShop,
  onToggleShopStatus,
  onDeleteShop,
  title = "Manage All Shops",
  subtitle = "Select a shop to edit, suspend/turn off its public page, or delete it permanently.",
}: ShopDirectoryPanelProps) {
  const [busyShopId, setBusyShopId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShopProfile | null>(null);

  if (shops.length === 0) {
    return null;
  }

  const handleToggle = async (shop: ShopProfile, nextState: boolean) => {
    setBusyShopId(shop.id);
    try {
      await onToggleShopStatus(shop.id, nextState);
    } finally {
      setBusyShopId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleteTarget(null);
    setBusyShopId(targetId);
    try {
      await onDeleteShop(targetId);
    } finally {
      setBusyShopId(null);
    }
  };

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-indigo-600 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {title} ({shops.length})
              </h2>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {shops.map((shop) => {
            const isSelected = shop.id === activeShopId;
            const isLive = shop.isPublished !== false;
            const isBusy = busyShopId === shop.id;
            const publicUrl = shop.username ? `/${shop.username}` : "/";

            return (
              <div
                key={shop.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/15"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectShop(shop.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      <SafeImage
                        src={
                          shop.profileImage ||
                          PLATFORM_BRANDING.defaultShopImagePath
                        }
                        alt={shop.shopName || "Shop"}
                        className="h-full w-full object-cover"
                        fallbackText={shop.shopName || "SH"}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {shop.shopName || "Untitled Shop"}
                        </p>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isLive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {isLive ? "Live" : "Suspended"}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="truncate">/{shop.username || "shop"}</span>
                        {clicksByShop && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 tabular-nums shrink-0">
                            <MousePointerClick className="h-2.5 w-2.5" />
                            <span>
                              {clicksByShop[shop.id] ?? 0}{" "}
                              {(clicksByShop[shop.id] ?? 0) === 1
                                ? "click"
                                : "clicks"}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  {isLive && shop.username && (
                    <Link
                      href={publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors shrink-0"
                      title={`Open ${publicUrl}`}
                      aria-label={`Open ${shop.shopName || "shop"} public page`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                  {isPlatformOwner ? (
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={isLive}
                        disabled={isBusy}
                        onChange={(checked) => void handleToggle(shop, checked)}
                        label={`Toggle status for ${shop.shopName || "shop"}`}
                      />
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                        <Power
                          className={`h-3 w-3 ${
                            isLive ? "text-emerald-600" : "text-rose-500"
                          }`}
                        />
                        <span>{isLive ? "On" : "Off"}</span>
                      </span>
                    </div>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-500">
                      Status: {isLive ? "Live" : "Suspended"}
                    </span>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        onSelectShop(shop.id);
                        onEditShop?.(shop.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3 w-3 text-indigo-600" />
                      <span>Edit</span>
                    </button>

                    {isPlatformOwner && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(shop)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition-colors cursor-pointer"
                        aria-label={`Delete ${shop.shopName || "shop"}`}
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Shop Permanently"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${
                deleteTarget.shopName || deleteTarget.username
              }" (/${
                deleteTarget.username
              })? This permanently removes its profile, links, appearance settings, and click analytics.`
            : ""
        }
        confirmLabel="Delete Shop"
        danger={true}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  );
}
