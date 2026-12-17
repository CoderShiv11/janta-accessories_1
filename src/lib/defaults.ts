import { SmartLinkStore } from "@/types";
import { THEME_PRESETS } from "./themes";

const defaultTheme =
  THEME_PRESETS.find((t) => t.id === "dark-premium")?.settings ??
  THEME_PRESETS[0].settings;

export function createDefaultStore(): SmartLinkStore {
  return {
    version: 1,
    profile: {
      id: "",
      shopName: "",
      username: "",
      tagline: "",
      description: "",
      address: "",
      profileImage: "",
      coverImage: "",
      showCoverImage: false,
      phone: "",
      whatsappNumber: "",
      email: "",
      instagramUsername: "",
      businessHours: "",
      category: "",
      verifiedBadge: false,
      isPublished: true,
    },
    links: [],
    appearance: { ...defaultTheme, profileId: "" },
    analytics: {
      totalClicks: 0,
      clicksByLink: {},
      history: [],
    },
    settings: {
      adminPassword: "",
    },
  };
}
