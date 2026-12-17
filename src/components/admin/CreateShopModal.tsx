"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Store, X } from "lucide-react";
import { CreateShopInput } from "@/types";
import { RESERVED_SHOP_SLUGS, sanitizeShopSlug } from "@/lib/branding";
import { Switch } from "@/components/ui/Switch";

interface CreateShopModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (
    input: CreateShopInput
  ) => Promise<{ ok: boolean; error?: string; notice?: string }>;
}

export function CreateShopModal({
  open,
  onClose,
  onCreate,
}: CreateShopModalProps) {
  const [shopName, setShopName] = useState("");
  const [username, setUsername] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [tagline, setTagline] = useState("");
  const [category, setCategory] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setShopName("");
    setUsername("");
    setSlugTouched(false);
    setTagline("");
    setCategory("");
    setAdminEmail("");
    setAdminPassword("");
    setIsPublished(true);
    setError("");
    setSaving(false);
  }, [open]);

  const handleShopNameChange = (value: string) => {
    setShopName(value);
    if (!slugTouched) {
      setUsername(sanitizeShopSlug(value));
    }
    if (error) setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedName = shopName.trim();
    const cleanSlug = sanitizeShopSlug(username || trimmedName);
    const trimmedEmail = adminEmail.trim().toLowerCase();

    if (!trimmedName) {
      setError("Shop name is required.");
      return;
    }
    if (!cleanSlug || cleanSlug.length < 2) {
      setError("URL slug must contain at least 2 alphanumeric characters.");
      return;
    }
    if (RESERVED_SHOP_SLUGS.has(cleanSlug)) {
      setError(`"${cleanSlug}" is a reserved route. Choose another URL slug.`);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid administrator email address.");
      return;
    }
    if (adminPassword.trim() && adminPassword.trim().length < 8) {
      setError("Initial password must be at least 8 characters if provided.");
      return;
    }

    setSaving(true);
    const res = await onCreate({
      shopName: trimmedName,
      username: cleanSlug,
      tagline: tagline.trim(),
      category: category.trim(),
      adminEmail: trimmedEmail,
      adminPassword: adminPassword.trim() || undefined,
      isPublished,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error || "Could not create shop.");
      return;
    }

    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !saving && onClose()}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-shop-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 my-6 w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Store className="h-4 w-4" />
                </div>
                <div>
                  <h2
                    id="create-shop-title"
                    className="text-base font-bold text-slate-900"
                  >
                    Create New Shop
                  </h2>
                  <p className="text-xs text-slate-500">
                    Provision an independent storefront and administrator
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Shop Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => handleShopNameChange(e.target.value)}
                  placeholder="Enter business or shop name"
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Public URL Slug <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 overflow-hidden focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                  <span className="bg-slate-50 px-3 py-2.5 text-xs font-mono text-slate-500 border-r border-slate-200">
                    /
                  </span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setUsername(sanitizeShopSlug(e.target.value));
                    }}
                    placeholder="your-shop-slug"
                    required
                    className="w-full px-3 py-2.5 text-sm font-mono text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Retail, Cafe, Services..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Short storefront headline"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Independent Shop Administrator
                </p>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Shop Admin Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="owner@yourbusiness.com"
                    required
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Initial Password{" "}
                    <span className="font-normal text-slate-400">
                      (optional — requires server service role key)
                    </span>
                  </label>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Min 8 characters or leave blank to invite via Supabase"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Publish Public Page Immediately
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Make /{username || "shop"} accessible without login
                  </p>
                </div>
                <Switch
                  checked={isPublished}
                  onChange={setIsPublished}
                  label="Publish shop"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{saving ? "Creating Shop..." : "Create Shop"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
