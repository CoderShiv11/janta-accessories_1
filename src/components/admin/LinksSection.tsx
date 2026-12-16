"use client";

import React, { useMemo, useState } from "react";
import { Reorder } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  GripVertical,
  Link2,
  MousePointerClick,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  AnalyticsData,
  AppearanceSettings,
  LinkItem,
  ShopProfile,
} from "@/types";
import { PlatformIcon, getPlatformMeta } from "@/lib/platforms";
import { getSafeExternalHref, isHttpProtocol } from "@/lib/url";
import { Switch } from "@/components/ui/Switch";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LivePhonePreview } from "./LivePhonePreview";

interface LinksSectionProps {
  profile: ShopProfile;
  links: LinkItem[];
  appearance: AppearanceSettings;
  analytics: AnalyticsData;
  onAddNew: () => void;
  onEdit: (link: LinkItem) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
  onReorder: (orderedIds: string[]) => void;
}

export function LinksSection({
  profile,
  links,
  appearance,
  analytics,
  onAddNew,
  onEdit,
  onDelete,
  onToggle,
  onReorder,
}: LinksSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "disabled"
  >("all");
  const [deleteTarget, setDeleteTarget] = useState<LinkItem | null>(null);

  const sortedLinks = useMemo(
    () => [...links].sort((a, b) => a.order - b.order),
    [links]
  );

  const isFiltering =
    searchQuery.trim().length > 0 || statusFilter !== "all";

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedLinks.filter((link) => {
      if (statusFilter === "active" && !link.enabled) return false;
      if (statusFilter === "disabled" && link.enabled) return false;
      if (
        q &&
        !link.title.toLowerCase().includes(q) &&
        !link.url.toLowerCase().includes(q) &&
        !link.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sortedLinks, searchQuery, statusFilter]);

  const moveByOffset = (id: string, offset: -1 | 1) => {
    const idx = sortedLinks.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const nextIdx = idx + offset;
    if (nextIdx < 0 || nextIdx >= sortedLinks.length) return;
    const copy = [...sortedLinks];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    onReorder(copy.map((l) => l.id));
  };

  const renderLinkRow = (link: LinkItem, index: number, canDrag: boolean) => {
    const meta = getPlatformMeta(link.platform);
    const clicks = analytics.clicksByLink[link.id] ?? 0;
    const safeHref = getSafeExternalHref(link.url);
    const external = isHttpProtocol(safeHref);

    return (
      <div
        className={`group flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border bg-white p-4 shadow-sm transition-all ${
          link.enabled
            ? "border-slate-200 hover:border-indigo-200"
            : "border-slate-200/80 bg-slate-50/70 opacity-75"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Drag Handle + Up/Down Fallback */}
          <div className="flex items-center gap-1 shrink-0">
            <div
              className={`rounded-lg p-1.5 text-slate-400 ${
                canDrag
                  ? "cursor-grab active:cursor-grabbing hover:bg-slate-100 hover:text-slate-600"
                  : "opacity-30 cursor-not-allowed"
              }`}
              title={
                canDrag
                  ? "Drag to reorder"
                  : "Clear filters to drag-and-drop reorder"
              }
            >
              <GripVertical className="h-4 w-4" />
            </div>
            {!isFiltering && (
              <div className="flex flex-col">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveByOffset(link.id, -1)}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                  aria-label={`Move ${link.title} up`}
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={index === sortedLinks.length - 1}
                  onClick={() => moveByOffset(link.id, 1)}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                  aria-label={`Move ${link.title} down`}
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* Platform Icon */}
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: meta.brandBg,
              color: meta.brandColor,
            }}
          >
            <PlatformIcon platform={link.platform} className="h-5 w-5" />
          </div>

          {/* Text Metadata */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-bold text-slate-900">
                {link.title}
              </p>
              {link.featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                  <Sparkles className="h-2.5 w-2.5" />
                  Popular
                </span>
              )}
              {!link.enabled && (
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  Disabled
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-500 mt-0.5">{link.url}</p>
            {link.description && (
              <p className="truncate text-[11px] text-slate-400 mt-0.5">
                {link.description}
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
            <MousePointerClick className="h-3.5 w-3.5 text-indigo-600" />
            <span>{clicks}</span>
          </div>

          <Switch
            checked={link.enabled}
            onChange={() => onToggle(link.id)}
            label={`Toggle ${link.title}`}
          />

          <a
            href={safeHref}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
            title="Preview link destination"
            aria-label={`Preview ${link.title}`}
          >
            <ExternalLink className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={() => onEdit(link)}
            className="rounded-xl p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 transition-colors cursor-pointer"
            title="Edit link"
            aria-label={`Edit ${link.title}`}
          >
            <Pencil className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setDeleteTarget(link)}
            className="rounded-xl p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
            title="Delete link"
            aria-label={`Delete ${link.title}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {/* Controls Header */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Manage Smart Links
                </h2>
                <p className="text-xs text-slate-500">
                  Drag and drop to reorder, toggle visibility, or customize each
                  link independently.
                </p>
              </div>
              <button
                type="button"
                onClick={onAddNew}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add New Link</span>
              </button>
            </div>

            {/* Search & Filter */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, URL, or description..."
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 self-start sm:self-auto">
                {(["all", "active", "disabled"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      statusFilter === status
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {isFiltering && sortedLinks.length > 0 && (
              <p className="text-xs text-amber-600">
                Showing filtered results. Clear search/status filters to drag and
                drop reorder links.
              </p>
            )}
          </div>

          {/* Links List */}
          {sortedLinks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Link2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                No links created yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Add your WhatsApp, Instagram, Google Maps, or store links to get
                started.
              </p>
              <button
                type="button"
                onClick={onAddNew}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add First Link</span>
              </button>
            </div>
          ) : filteredLinks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No links match your current filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
                className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          ) : isFiltering ? (
            <div className="space-y-3">
              {filteredLinks.map((link, idx) => (
                <div key={link.id}>{renderLinkRow(link, idx, false)}</div>
              ))}
            </div>
          ) : (
            <Reorder.Group
              axis="y"
              values={sortedLinks}
              onReorder={(newOrder) => onReorder(newOrder.map((l) => l.id))}
              className="space-y-3"
            >
              {sortedLinks.map((link, idx) => (
                <Reorder.Item
                  key={link.id}
                  value={link}
                  className="list-none"
                >
                  {renderLinkRow(link, idx, true)}
                </Reorder.Item>
              ))}
            </Reorder.Group>
          )}
        </div>

        {/* Live Preview */}
        <div className="xl:sticky xl:top-6 self-start">
          <LivePhonePreview
            profile={profile}
            links={links}
            appearance={appearance}
          />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Smart Link"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Link"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
      />
    </>
  );
}
