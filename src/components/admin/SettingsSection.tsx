"use client";

import React, { useRef, useState } from "react";
import {
  BarChart3,
  Download,
  FileJson,
  Loader2,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import {
  AdminRole,
  AnalyticsData,
  AppearanceSettings,
  LinkItem,
  ShopAdminAssignment,
  ShopProfile,
} from "@/types";
import { PLATFORM_BRANDING } from "@/lib/branding";
import { useToast } from "@/context/ToastContext";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface SettingsSectionProps {
  store: {
    profile: ShopProfile;
    links: LinkItem[];
    appearance: AppearanceSettings;
    analytics: AnalyticsData;
  };
  admins: ShopAdminAssignment[];
  role: AdminRole;
  onResetAnalytics: () => Promise<void> | void;
  onAssignAdmin: (
    email: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onRemoveAdmin: (
    assignmentId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteShop: () => Promise<void>;
}

export function SettingsSection({
  store,
  admins,
  role,
  onResetAnalytics,
  onAssignAdmin,
  onRemoveAdmin,
  onDeleteShop,
}: SettingsSectionProps) {
  const { showToast } = useToast();
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [assigningAdmin, setAssigningAdmin] = useState(false);
  const [confirmResetAnalytics, setConfirmResetAnalytics] = useState(false);
  const [confirmDeleteShop, setConfirmDeleteShop] = useState(false);

  const isPlatformOwner = role === "platform_owner";

  const handleExportJson = () => {
    try {
      const payload = JSON.stringify(store, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      const filePrefix = store.profile.username || "shop";
      a.href = url;
      a.download = `${filePrefix}-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Shop backup exported as JSON", "success");
    } catch {
      showToast("Failed to export backup", "error");
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.profile || !Array.isArray(parsed.links)) {
        showToast(
          "Invalid backup file",
          "error",
          "Missing required profile or links data."
        );
        return;
      }
      showToast(
        "Backup validated",
        "info",
        `Verified ${parsed.links.length} links for ${
          parsed.profile.shopName || "shop"
        }.`
      );
    } catch {
      showToast("Could not read selected file", "error");
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newAdminEmail.trim().toLowerCase();
    if (!email) return;

    setAssigningAdmin(true);
    const res = await onAssignAdmin(email);
    setAssigningAdmin(false);

    if (res.ok) {
      setNewAdminEmail("");
      showToast("Shop administrator assigned", "success");
    } else {
      showToast("Could not assign administrator", "error", res.error);
    }
  };

  return (
    <>
      <div className="max-w-3xl space-y-6">
        {/* Independent Shop Administrators */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <UserCheck className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Shop Administrators
              </h2>
              <p className="text-xs text-slate-500">
                Independent shop administrators scoped strictly to{" "}
                <strong>{store.profile.shopName}</strong>.
              </p>
            </div>
          </div>

          {admins.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
              No independent shop administrator assigned yet. Currently managed
              by the {PLATFORM_BRANDING.name} platform owner.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {admins.map((admin) => (
                <div
                  key={admin.id}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {admin.email}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {admin.userId
                        ? "Active Supabase Auth account linked"
                        : "Pre-assigned — will link automatically on first sign-in"}
                    </p>
                  </div>
                  {isPlatformOwner && (
                    <button
                      type="button"
                      onClick={() => void onRemoveAdmin(admin.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                      aria-label={`Remove ${admin.email}`}
                      title="Remove shop administrator"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {isPlatformOwner && (
            <form onSubmit={handleAssignSubmit} className="flex flex-wrap gap-2">
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Assign shop admin email (e.g. manager@shop.com)"
                required
                className="flex-1 min-w-[220px] rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={assigningAdmin}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {assigningAdmin ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>Assign Admin</span>
              </button>
            </form>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-900">
            <ShieldAlert className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
            <p>
              Password resets are handled securely via Supabase Auth on{" "}
              <code className="bg-sky-100 px-1 py-0.5 rounded text-sky-800 font-mono text-[10px]">
                /admin/forgot-password
              </code>
              . Public admin registration is disabled.
            </p>
          </div>
        </section>

        {/* Backup & Export */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <FileJson className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Shop Backup (JSON)
              </h2>
              <p className="text-xs text-slate-500">
                Export this shop&apos;s profile, links, appearance theme, and
                analytics to a JSON file.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Export JSON Backup</span>
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Validate JSON Backup</span>
            </button>
          </div>
        </section>

        {/* Danger / Reset Controls */}
        <section className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-rose-100 pb-4">
            <Trash2 className="h-5 w-5 text-rose-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Analytics &amp; Shop Lifecycle
              </h2>
              <p className="text-xs text-slate-500">
                Clear click analytics for this shop or remove the shop from{" "}
                {PLATFORM_BRANDING.name}.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setConfirmResetAnalytics(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <BarChart3 className="h-4 w-4 text-amber-600" />
              <span>Reset Shop Analytics</span>
            </button>

            {isPlatformOwner && (
              <button
                type="button"
                onClick={() => setConfirmDeleteShop(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete This Shop</span>
              </button>
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmResetAnalytics}
        title="Reset Shop Analytics"
        description={`This will permanently delete all click tracking data from Supabase for "${store.profile.shopName}". Links and profile settings will not be affected.`}
        confirmLabel="Reset Analytics"
        onCancel={() => setConfirmResetAnalytics(false)}
        onConfirm={() => {
          void onResetAnalytics();
          setConfirmResetAnalytics(false);
        }}
      />

      <ConfirmDialog
        open={confirmDeleteShop}
        title="Delete Shop Permanently"
        description={`Are you sure you want to delete "${store.profile.shopName}" (/${store.profile.username})? This permanently removes its profile, links, appearance settings, and click analytics.`}
        confirmLabel="Delete Shop"
        danger={true}
        onCancel={() => setConfirmDeleteShop(false)}
        onConfirm={() => {
          void onDeleteShop();
          setConfirmDeleteShop(false);
        }}
      />
    </>
  );
}
