export const PLATFORM_BRANDING = {
  name: "OTOSolutions",
  identity: "Offline to Online",
  tagline: "Your Business. Our Technology.",
  owner: "OTOSolutions",
  supportEmail: "admin@otosolutions.in",
  websiteUrl: "https://otosolutions.in",
  logoPath: "/images/otosolutions-logo.jpg",
  defaultShopImagePath: "/images/shop-placeholder.svg",
} as const;

export const RESERVED_SHOP_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "login",
  "forgot-password",
  "reset-password",
  "images",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export function sanitizeShopSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
