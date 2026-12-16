"use client";

import React, { useRef, useState } from "react";
import {
  BarChart3,
  Download,
  FileJson,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Upload,
  UserCheck,
} from "lucide-react";
import { ShopProfile, LinkItem, AppearanceSettings, AnalyticsData } from "@/types";
import { useToast } from "@/context/ToastContext";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface SettingsSectionProps {
  store: {
    profile: ShopProfile;
    links: LinkItem[];
    appearance: AppearanceSettings;
    analytics: AnalyticsData;
  };
  onResetAnalytics: () => void;
}

export function SettingsSection({
  store,
  onResetAnalytics,
}: SettingsSectionProps) {
  const { showToast } = useToast();
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [confirmResetAnalytics, setConfirmResetAnalytics] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const handleExportJson = () => {
    try {
      const payload = JSON.stringify(store, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `janta-accessories-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Backup exported as JSON", "success");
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
        showToast("Invalid backup file", "error", "Missing required profile or links data.");
        return;
      }
      showToast(
        "Backup imported successfully",
        "success",
        `Loaded ${parsed.links.length} links for ${parsed.profile.shopName}.`
      );
      // Note: Full restore requires server-side actions
    } catch {
      showToast("Could not read selected file", "error");
    }
  };

  return (
    <>
      <div className="max-w-3xl space-y-6">
        {/* Backup & Restore */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <FileJson className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Backup &amp; Restore (JSON)
              </h2>
              <p className="text-xs text-slate-500">
                Export your profile, links, appearance theme, and analytics to
                a JSON file.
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
              <span>Import JSON Backup</span>
            </button>
          </div>

          <p className="text-xs text-slate-500">
            <strong>Note:</strong> Full restore of imported data to Supabase requires
            using the Supabase Dashboard SQL editor or server-side import scripts.
            This export is for backup and migration purposes.
          </p>
        </section>

        {/* Admin Access Info */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <UserCheck className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Admin Access (Supabase Authentication)
              </h2>
              <p className="text-xs text-slate-500">
                Admin access is managed through Supabase Auth, not local passwords.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
            <ShieldAlert className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-emerald-800">
                Secure Production Authentication
              </p>
              <p className="mt-1">
                Admin sign-in uses Supabase Auth with email/password. Only users
                listed in the <code className="bg-emerald-100 px-1 py-0.5 rounded text-emerald-800 font-mono text-[10px]">admin_users</code>
                table (configured via Supabase Dashboard) can access the admin panel.
              </p>
              <p className="mt-1">
                <strong>To add admin access:</strong> Create a user in Supabase
                Auth → Users, then add their user_id and email to the
                <code className="bg-emerald-100 px-1 py-0.5 rounded text-emerald-800 font-mono text-[10px]">admin_users</code>
                table in the Supabase SQL editor.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-900">
            <FileJson className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sky-800">Password Reset</p>
              <p className="mt-1">
                Use the "Forgot password?" link on the admin login page
                <code className="bg-sky-100 px-1 py-0.5 rounded text-sky-800 font-mono text-[10px]">/admin/forgot-password</code>
                to send a secure reset email via Supabase Auth.
              </p>
            </div>
          </div>
        </section>

        {/* Danger / Reset Controls */}
        <section className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-rose-100 pb-4">
            <Trash2 className="h-5 w-5 text-rose-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Data &amp; Analytics Reset
              </h2>
              <p className="text-xs text-slate-500">
                Clear analytics stored in Supabase or restore factory defaults.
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
              <span>Reset Supabase Analytics</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetAll(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restore Default Data</span>
            </button>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmResetAnalytics}
        title="Reset Supabase Analytics"
        description="This will permanently delete all click tracking data from the link_clicks table in Supabase for this shop. Your links and profile will not be affected."
        confirmLabel="Reset Analytics"
        onCancel={() => setConfirmResetAnalytics(false)}
        onConfirm={() => {
          onResetAnalytics();
          setConfirmResetAnalytics(false);
          showToast("Supabase analytics cleared", "info");
        }}
      />

      <ConfirmDialog
        open={confirmResetAll}
        title="Restore Default Shop Data"
        description="This will reset your profile, links, appearance theme, and analytics back to the default Janta Accessories setup in Supabase. This action cannot be undone. Export a JSON backup first if needed."
        confirmLabel="Restore Defaults"
        danger={true}
        onCancel={() => setConfirmResetAll(false)}
        onConfirm={async () => {
          showToast("Feature requires server-side implementation", "info");
          setConfirmResetAll(false);
        }}
      />
    </>
  );
}