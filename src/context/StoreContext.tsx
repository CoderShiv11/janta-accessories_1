"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AppearanceSettings,
  LinkItem,
  ShopProfile,
  SmartLinkStore,
  ThemeId,
} from "@/types";
import { createDefaultStore } from "@/lib/defaults";
import { getThemePresetById } from "@/lib/themes";

export interface LinkInput {
  title: string;
  url: string;
  platform: LinkItem["platform"];
  description: string;
  enabled: boolean;
  customBgColor?: string;
  customTextColor?: string;
  featured?: boolean;
}

interface StoreContextValue {
  store: SmartLinkStore;
  isHydrated: boolean;
  recoveredFromCorruption: boolean;
  updateProfile: (partial: Partial<ShopProfile>) => void;
  addLink: (input: LinkInput) => { ok: boolean; error?: string };
  updateLink: (
    id: string,
    partial: Partial<LinkInput>
  ) => { ok: boolean; error?: string };
  deleteLink: (id: string) => void;
  toggleLink: (id: string) => void;
  reorderLinks: (orderedIds: string[]) => void;
  updateAppearance: (partial: Partial<AppearanceSettings>) => void;
  applyThemePreset: (themeId: ThemeId) => void;
  trackClick: (linkId: string) => void;
  resetAnalytics: () => void;
  importStore: (imported: SmartLinkStore) => void;
  resetToDefaults: () => void;
  isTitleUnique: (title: string, excludeId?: string) => boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<SmartLinkStore>(() => createDefaultStore());
  const [isHydrated, setIsHydrated] = useState(false);
  const [recoveredFromCorruption, setRecoveredFromCorruption] = useState(false);

  useEffect(() => {
    const loaded = createDefaultStore();
    setStore(loaded);
    setRecoveredFromCorruption(false);
    setIsHydrated(true);
  }, []);

  const commitStore = useCallback(
    (updater: (prev: SmartLinkStore) => SmartLinkStore) => {
      setStore((prev) => updater(prev));
    },
    []
  );

  const isTitleUnique = useCallback(
    (title: string, excludeId?: string) => {
      const normalized = title.trim().toLowerCase();
      if (!normalized) return false;
      return !store.links.some(
        (link) =>
          link.id !== excludeId && link.title.trim().toLowerCase() === normalized
      );
    },
    [store.links]
  );

  const updateProfile = useCallback(
    (partial: Partial<ShopProfile>) => {
      commitStore((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...partial },
      }));
    },
    [commitStore]
  );

  const addLink = useCallback(
    (input: LinkInput): { ok: boolean; error?: string } => {
      const trimmedTitle = input.title.trim();
      if (!trimmedTitle) {
        return { ok: false, error: "Link title is required." };
      }

      const duplicate = store.links.some(
        (l) => l.title.trim().toLowerCase() === trimmedTitle.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `A link named "${trimmedTitle}" already exists. Each link must have a unique name.`,
        };
      }

      const now = new Date().toISOString();
      const newLink: LinkItem = {
        id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        profileId: store.profile.id,
        title: trimmedTitle,
        url: input.url.trim(),
        platform: input.platform,
        icon: input.platform,
        description: input.description.trim(),
        enabled: input.enabled,
        order: store.links.length,
        customBgColor: input.customBgColor || undefined,
        customTextColor: input.customTextColor || undefined,
        featured: Boolean(input.featured),
        createdAt: now,
        updatedAt: now,
      };

      commitStore((prev) => ({
        ...prev,
        links: [...prev.links, newLink].map((item, idx) => ({
          ...item,
          order: idx,
        })),
      }));

      return { ok: true };
    },
    [commitStore, store.links, store.profile.id]
  );

  const updateLink = useCallback(
    (id: string, partial: Partial<LinkInput>): { ok: boolean; error?: string } => {
      if (partial.title !== undefined) {
        const trimmedTitle = partial.title.trim();
        if (!trimmedTitle) {
          return { ok: false, error: "Link title is required." };
        }
        const duplicate = store.links.some(
          (l) =>
            l.id !== id &&
            l.title.trim().toLowerCase() === trimmedTitle.toLowerCase()
        );
        if (duplicate) {
          return {
            ok: false,
            error: `A link named "${trimmedTitle}" already exists. Each link must have a unique name.`,
          };
        }
      }

      const now = new Date().toISOString();
      commitStore((prev) => ({
        ...prev,
        links: prev.links.map((link) => {
          if (link.id !== id) return link;
          return {
            ...link,
            ...(partial.title !== undefined ? { title: partial.title.trim() } : {}),
            ...(partial.url !== undefined ? { url: partial.url.trim() } : {}),
            ...(partial.platform !== undefined ? { platform: partial.platform } : {}),
            ...(partial.description !== undefined
              ? { description: partial.description.trim() }
              : {}),
            ...(partial.enabled !== undefined ? { enabled: partial.enabled } : {}),
            ...(partial.customBgColor !== undefined
              ? { customBgColor: partial.customBgColor || undefined }
              : {}),
            ...(partial.customTextColor !== undefined
              ? { customTextColor: partial.customTextColor || undefined }
              : {}),
            ...(partial.featured !== undefined
              ? { featured: Boolean(partial.featured) }
              : {}),
            updatedAt: now,
          };
        }),
      }));

      return { ok: true };
    },
    [commitStore, store.links]
  );

  const deleteLink = useCallback(
    (id: string) => {
      commitStore((prev) => ({
        ...prev,
        links: prev.links
          .filter((l) => l.id !== id)
          .map((item, idx) => ({ ...item, order: idx })),
      }));
    },
    [commitStore]
  );

  const toggleLink = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commitStore((prev) => ({
        ...prev,
        links: prev.links.map((l) =>
          l.id === id ? { ...l, enabled: !l.enabled, updatedAt: now } : l
        ),
      }));
    },
    [commitStore]
  );

  const reorderLinks = useCallback(
    (orderedIds: string[]) => {
      commitStore((prev) => {
        const map = new Map(prev.links.map((l) => [l.id, l]));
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
        return {
          ...prev,
          links: reordered.map((item, idx) => ({ ...item, order: idx })),
        };
      });
    },
    [commitStore]
  );

  const updateAppearance = useCallback(
    (partial: Partial<AppearanceSettings>) => {
      commitStore((prev) => ({
        ...prev,
        appearance: { ...prev.appearance, ...partial },
      }));
    },
    [commitStore]
  );

  const applyThemePreset = useCallback(
    (themeId: ThemeId) => {
      const preset = getThemePresetById(themeId);
      commitStore((prev) => ({
        ...prev,
        appearance: { ...preset.settings },
      }));
    },
    [commitStore]
  );

  const trackClick = useCallback(
    (linkId: string) => {
      commitStore((prev) => {
        const target = prev.links.find((l) => l.id === linkId);
        if (!target) return prev;
        const event = {
          id: `clk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          linkId: target.id,
          linkTitle: target.title,
          platform: target.platform,
          timestamp: new Date().toISOString(),
        };
        return {
          ...prev,
          analytics: {
            totalClicks: prev.analytics.totalClicks + 1,
            clicksByLink: {
              ...prev.analytics.clicksByLink,
              [target.id]: (prev.analytics.clicksByLink[target.id] ?? 0) + 1,
            },
            history: [event, ...prev.analytics.history].slice(0, 100),
          },
        };
      });
    },
    [commitStore]
  );

  const resetAnalytics = useCallback(() => {
    commitStore((prev) => ({
      ...prev,
      analytics: {
        totalClicks: 0,
        clicksByLink: {},
        history: [],
      },
    }));
  }, [commitStore]);

  const importStore = useCallback(
    (imported: SmartLinkStore) => {
      commitStore(() => imported);
    },
    [commitStore]
  );

  const resetToDefaults = useCallback(() => {
    const defaults = createDefaultStore();
    commitStore(() => defaults);
  }, [commitStore]);

  const value = useMemo<StoreContextValue>(
    () => ({
      store,
      isHydrated,
      recoveredFromCorruption,
      updateProfile,
      addLink,
      updateLink,
      deleteLink,
      toggleLink,
      reorderLinks,
      updateAppearance,
      applyThemePreset,
      trackClick,
      resetAnalytics,
      importStore,
      resetToDefaults,
      isTitleUnique,
    }),
    [
      store,
      isHydrated,
      recoveredFromCorruption,
      updateProfile,
      addLink,
      updateLink,
      deleteLink,
      toggleLink,
      reorderLinks,
      updateAppearance,
      applyThemePreset,
      trackClick,
      resetAnalytics,
      importStore,
      resetToDefaults,
      isTitleUnique,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within StoreProvider");
  }
  return ctx;
}