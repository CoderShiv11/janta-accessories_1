"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Loader2, Sparkles, X } from "lucide-react";
import {
  AppearanceSettings,
  LinkInput,
  LinkItem,
  PlatformType,
} from "@/types";
import { PLATFORMS, PlatformIcon, getPlatformMeta } from "@/lib/platforms";
import { validateLinkUrl } from "@/lib/url";
import { getButtonRadiusClass } from "@/lib/themes";
import { Switch } from "@/components/ui/Switch";

interface LinkModalProps {
  open: boolean;
  editingLink: LinkItem | null;
  appearance: AppearanceSettings;
  isTitleUnique: (title: string, excludeId?: string) => boolean;
  onSave: (input: LinkInput) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
}

export function LinkModal({
  open,
  editingLink,
  appearance,
  isTitleUnique,
  onSave,
  onClose,
}: LinkModalProps) {
  const [platform, setPlatform] = useState<PlatformType>("whatsapp");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [useCustomColors, setUseCustomColors] = useState(false);
  const [customBgColor, setCustomBgColor] = useState("#16A34A");
  const [customTextColor, setCustomTextColor] = useState("#FFFFFF");
  const [titleError, setTitleError] = useState("");
  const [urlError, setUrlError] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSaving(false);
    if (editingLink) {
      setPlatform(editingLink.platform);
      setTitle(editingLink.title);
      setUrl(editingLink.url);
      setDescription(editingLink.description);
      setEnabled(editingLink.enabled);
      setFeatured(Boolean(editingLink.featured));
      const hasCustom = Boolean(
        editingLink.customBgColor || editingLink.customTextColor
      );
      setUseCustomColors(hasCustom);
      setCustomBgColor(editingLink.customBgColor || appearance.buttonBgColor);
      setCustomTextColor(
        editingLink.customTextColor || appearance.buttonTextColor
      );
      setTitleTouched(true);
    } else {
      const meta = getPlatformMeta("whatsapp");
      setPlatform("whatsapp");
      setTitle("");
      setUrl("");
      setDescription("");
      setEnabled(true);
      setFeatured(false);
      setUseCustomColors(false);
      setCustomBgColor(meta.brandColor);
      setCustomTextColor("#FFFFFF");
      setTitleTouched(false);
    }
    setTitleError("");
    setUrlError("");
  }, [open, editingLink, appearance.buttonBgColor, appearance.buttonTextColor]);

  const handlePlatformSelect = (nextPlatform: PlatformType) => {
    setPlatform(nextPlatform);
    const meta = getPlatformMeta(nextPlatform);
    if (!editingLink && !titleTouched && !title.trim()) {
      setTitle(meta.defaultTitle);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let hasErr = false;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError("Link title is required.");
      hasErr = true;
    } else if (!isTitleUnique(trimmedTitle, editingLink?.id)) {
      setTitleError(
        `A link named "${trimmedTitle}" already exists. Each link must have a unique name.`
      );
      hasErr = true;
    } else {
      setTitleError("");
    }

    const urlResult = validateLinkUrl(url);
    if (!urlResult.valid) {
      setUrlError(urlResult.error || "Please enter a valid URL.");
      hasErr = true;
    } else {
      setUrlError("");
    }

    if (hasErr) return;

    setSaving(true);
    const res = await onSave({
      title: trimmedTitle,
      url: urlResult.normalized,
      platform,
      description: description.trim(),
      enabled,
      featured,
      customBgColor: useCustomColors ? customBgColor : undefined,
      customTextColor: useCustomColors ? customTextColor : undefined,
    });
    setSaving(false);

    if (!res.ok) {
      setTitleError(res.error || "Could not save link.");
      return;
    }

    onClose();
  };

  const activeMeta = getPlatformMeta(platform);
  const previewBg = useCustomColors ? customBgColor : appearance.buttonBgColor;
  const previewText = useCustomColors
    ? customTextColor
    : appearance.buttonTextColor;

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
            aria-labelledby="link-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 my-6 w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2
                  id="link-modal-title"
                  className="text-lg font-bold text-slate-900"
                >
                  {editingLink ? "Edit Smart Link" : "Add New Smart Link"}
                </h2>
                <p className="text-xs text-slate-500">
                  Link titles are independent from URLs and saved to PostgreSQL.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="max-h-[80vh] overflow-y-auto p-6 space-y-5"
            >
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                  Select Platform Icon
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PLATFORMS.map((item) => {
                    const selected = platform === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handlePlatformSelect(item.id)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-all cursor-pointer ${
                          selected
                            ? "border-indigo-600 bg-indigo-50/70 text-indigo-700 ring-2 ring-indigo-600/20"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: item.brandBg,
                            color: item.brandColor,
                          }}
                        >
                          <PlatformIcon platform={item.id} className="h-4 w-4" />
                        </span>
                        <span className="text-[11px] font-semibold leading-tight truncate w-full">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Custom Link Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setTitleTouched(true);
                      if (titleError) setTitleError("");
                    }}
                    placeholder={activeMeta.defaultTitle}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                      titleError
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                    }`}
                  />
                  {titleError && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {titleError}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Destination URL <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      if (urlError) setUrlError("");
                    }}
                    placeholder={activeMeta.placeholderUrl}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                      urlError
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                    }`}
                  />
                  {urlError && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {urlError}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Short Description{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Chat with us for mobile cases & instant pricing"
                  maxLength={120}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Active on Public Page
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Show this link to visitors
                    </p>
                  </div>
                  <Switch
                    checked={enabled}
                    onChange={setEnabled}
                    label="Toggle link enabled"
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-500 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Featured Highlight
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Adds accent border &amp; Popular pill
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={featured}
                    onChange={setFeatured}
                    label="Toggle featured link"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Custom Button Colors
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Override the global theme colors for this specific button
                    </p>
                  </div>
                  <Switch
                    checked={useCustomColors}
                    onChange={setUseCustomColors}
                    label="Toggle custom button colors"
                  />
                </div>

                {useCustomColors && (
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Button Background
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={
                            /^#[0-9A-Fa-f]{6}$/.test(customBgColor)
                              ? customBgColor
                              : "#16A34A"
                          }
                          onChange={(e) => setCustomBgColor(e.target.value)}
                          className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                        />
                        <input
                          type="text"
                          value={customBgColor}
                          onChange={(e) => setCustomBgColor(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Button Text Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={
                            /^#[0-9A-Fa-f]{6}$/.test(customTextColor)
                              ? customTextColor
                              : "#FFFFFF"
                          }
                          onChange={(e) => setCustomTextColor(e.target.value)}
                          className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                        />
                        <input
                          type="text"
                          value={customTextColor}
                          onChange={(e) => setCustomTextColor(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-800"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-slate-900 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                  Button Preview
                </p>
                <div
                  className={`flex items-center gap-3.5 border px-4 py-3 ${getButtonRadiusClass(
                    appearance.buttonRadius
                  )}`}
                  style={{
                    backgroundColor: previewBg,
                    color: previewText,
                    borderColor: featured
                      ? appearance.accentColor
                      : appearance.buttonBorderColor,
                  }}
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: activeMeta.brandBg,
                      color: activeMeta.brandColor,
                    }}
                  >
                    <PlatformIcon platform={platform} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold">
                        {title.trim() || activeMeta.defaultTitle}
                      </p>
                      {featured && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                          style={{
                            backgroundColor: `${appearance.accentColor}22`,
                            color: appearance.accentColor,
                          }}
                        >
                          Popular
                        </span>
                      )}
                    </div>
                    {description.trim() && (
                      <p className="truncate text-xs opacity-75">
                        {description}
                      </p>
                    )}
                  </div>
                  <ArrowUpRight className="h-4 w-4 opacity-60 shrink-0" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {saving
                      ? "Saving..."
                      : editingLink
                      ? "Save Changes"
                      : "Add Link"}
                  </span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
