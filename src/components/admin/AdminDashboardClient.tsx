"use client";

import React, { useState } from "react";
import { Menu, Plus } from "lucide-react";
import { AdminTab, LinkItem, ShopProfile, AppearanceSettings, AnalyticsData, ThemeId } from "@/types";
import { LinkInput } from "@/types";
import { useToast } from "@/context/ToastContext";
import { getThemePresetById } from "@/lib/themes";
import { AdminSidebar } from "./AdminSidebar";
import { DashboardSection } from "./DashboardSection";
import { ProfileSection } from "./ProfileSection";
import { LinksSection } from "./LinksSection";
import { AppearanceSection } from "./AppearanceSection";
import { PreviewSection } from "./PreviewSection";
import { SettingsSection } from "./SettingsSection";
import { LinkModal } from "./LinkModal";
import { updateProfileAction, createLinkAction, updateLinkAction, deleteLinkAction, toggleLinkAction, reorderLinksAction, updateAppearanceAction, resetAnalyticsAction, logoutAction } from "@/app/actions/admin";

interface AdminDashboardClientProps {
  initialData: {
    profile: ShopProfile;
    links: LinkItem[];
    appearance: AppearanceSettings;
    analytics: AnalyticsData;
  };
  profileId: string;
}

const TAB_TITLES: Record<AdminTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Overview",
    subtitle: "Store performance and summary",
  },
  profile: {
    title: "Shop Profile",
    subtitle: "Manage business identity and contact details",
  },
  links: {
    title: "Store Links",
    subtitle: "Manage and organize your business links",
  },
  appearance: {
    title: "Design Studio",
    subtitle: "Customize your store front appearance",
  },
  preview: {
    title: "Live Preview",
    subtitle: "Review your public store experience",
  },
  settings: {
    title: "Settings",
    subtitle: "Platform and data configuration",
  },
};

export function AdminDashboardClient({ initialData, profileId }: AdminDashboardClientProps) {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);

  const [profile, setProfile] = useState<ShopProfile>(initialData.profile);
  const [links, setLinks] = useState<LinkItem[]>(initialData.links);
  const [appearance, setAppearance] = useState<AppearanceSettings>(initialData.appearance);
  const [analytics, setAnalytics] = useState<AnalyticsData>(initialData.analytics);

  const handleOpenAddModal = () => {
    setEditingLink(null);
    setLinkModalOpen(true);
  };

  const handleOpenEditModal = (link: LinkItem) => {
    setEditingLink(link);
    setLinkModalOpen(true);
  };

  const handleSaveLink = async (input: LinkInput) => {
    if (editingLink) {
      const res = await updateLinkAction(editingLink.id, profileId, input);
      if (res.ok) {
        showToast("Link updated", "success");
        setLinks((prev) => prev.map((l) => (l.id === editingLink.id ? { ...l, ...res.data } : l)));
      } else if (res.unauthorized) {
        window.location.href = "/admin/login?error=unauthorized";
      }
      return res;
    }
    const res = await createLinkAction(profileId, input);
    if (res.ok) {
      showToast("Link added", "success");
      setLinks((prev) => [...prev, res.data!]);
    } else if (res.unauthorized) {
      window.location.href = "/admin/login?error=unauthorized";
    }
    return res;
  };

  const handleDeleteLink = async (id: string) => {
    const res = await deleteLinkAction(id, profileId);
    if (res.ok) {
      setLinks((prev) => prev.filter((l) => l.id !== id));
      showToast("Link removed", "info");
    } else if (res.unauthorized) {
      window.location.href = "/admin/login?error=unauthorized";
    }
  };

  const handleToggleLink = async (id: string) => {
    const target = links.find((l) => l.id === id);
    const newActive = !target?.enabled;
    const res = await toggleLinkAction(id, profileId, newActive);
    if (res.ok) {
      setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, enabled: newActive } : l)));
      showToast(newActive ? "Link enabled" : "Link disabled", "info");
    } else if (res.unauthorized) {
      window.location.href = "/admin/login?error=unauthorized";
    }
  };

  const handleReorderLinks = async (orderedIds: string[]) => {
    const res = await reorderLinksAction(profileId, orderedIds);
    if (res.ok) {
      const map = new Map(links.map((l) => [l.id, l]));
      const reordered: LinkItem[] = [];
      for (const id of orderedIds) {
        const found = map.get(id);
        if (found) {
          reordered.push(found);
          map.delete(id);
        }
      }
      for (const leftover of map.values()) {
        reordered.push(leftover);
      }
      setLinks(reordered.map((item, idx) => ({ ...item, order: idx })));
    } else if (res.unauthorized) {
      window.location.href = "/admin/login?error=unauthorized";
    }
  };

  const handleUpdateProfile = async (partial: Partial<ShopProfile>) => {
    const res = await updateProfileAction(profileId, partial);
    if (res.ok) {
      setProfile((prev) => ({ ...prev, ...res.data }));
      showToast("Profile updated", "success");
    } else if (res.unauthorized) {
      window.location.href = "/admin/login?error=unauthorized";
    }
    return res;
  };

  const handleUpdateAppearance = async (settings: AppearanceSettings) => {
    const res = await updateAppearanceAction(profileId, settings);
    if (res.ok) {
      setAppearance(settings);
      showToast("Appearance saved", "success");
    } else if (res.unauthorized) {
      window.location.href = "/admin/login?error=unauthorized";
    }
    return res;
  };

  const handleResetAnalytics = async () => {
    const res = await resetAnalyticsAction(profileId);
    if (res.ok) {
      setAnalytics({ totalClicks: 0, clicksByLink: {}, history: [] });
      showToast("Analytics reset", "info");
    } else if (res.unauthorized) {
      window.location.href = "/admin/login?error=unauthorized";
    }
  };

  const handleLogout = async () => {
    await logoutAction();
    window.location.href = "/admin/login";
  };

  const handleImageUploaded = (field: "profileImage" | "coverImage", url: string) => {
    setProfile((prev) => ({ ...prev, [field]: url }));
  };

  const activeLinksCount = links.filter((l) => l.enabled).length;
  const headerInfo = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-slate-900 flex flex-col lg:flex-row antialiased">
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        profile={profile}
        activeLinksCount={activeLinksCount}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-md px-6 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-md border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 transition-colors"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold text-slate-900 tracking-tight">
                  {headerInfo.title}
                </h1>
                <p className="hidden sm:block truncate text-[11px] font-semibold text-slate-400 uppercase tracking-widest">
                  {headerInfo.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {activeTab !== "links" && (
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-slate-800 transition-all cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline uppercase tracking-widest">Add Link</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 p-6 sm:p-10 max-w-5xl w-full mx-auto">
          {activeTab === "dashboard" && (
            <DashboardSection
              profile={profile}
              links={links}
              analytics={analytics}
              onNavigate={setActiveTab}
              onOpenNewLink={handleOpenAddModal}
            />
          )}

          {activeTab === "profile" && (
            <ProfileSection
              profile={profile}
              links={links}
              appearance={appearance}
              onSaveProfile={handleUpdateProfile}
              onImageUploaded={handleImageUploaded}
              onUnauthorized={() => window.location.href = "/admin/login?error=unauthorized"}
            />
          )}

          {activeTab === "links" && (
            <LinksSection
              profile={profile}
              links={links}
              appearance={appearance}
              analytics={analytics}
              onAddNew={handleOpenAddModal}
              onEdit={handleOpenEditModal}
              onDelete={handleDeleteLink}
              onToggle={handleToggleLink}
              onReorder={handleReorderLinks}
            />
          )}

          {activeTab === "appearance" && (
            <AppearanceSection
              profile={profile}
              links={links}
              appearance={appearance}
              onUpdateAppearance={(partial) => handleUpdateAppearance({ ...appearance, ...partial })}
              onApplyPreset={(themeId) => {
                const preset = getThemePresetById(themeId);
                handleUpdateAppearance({ ...appearance, ...preset.settings });
              }}
            />
          )}

          {activeTab === "preview" && (
            <PreviewSection
              profile={profile}
              links={links}
              appearance={appearance}
            />
          )}

          {activeTab === "settings" && (
            <SettingsSection
              store={{ profile, links, appearance, analytics }}
              onResetAnalytics={handleResetAnalytics}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Link Modal */}
      <LinkModal
        open={linkModalOpen}
        editingLink={editingLink}
        appearance={appearance}
        isTitleUnique={(title, excludeId) => {
          const normalized = title.trim().toLowerCase();
          if (!normalized) return false;
          return !links.some(
            (link) =>
              link.id !== excludeId && link.title.trim().toLowerCase() === normalized
          );
        }}
        onSave={handleSaveLink}
        onClose={() => {
          setLinkModalOpen(false);
          setEditingLink(null);
        }}
      />
    </div>
  );
}
