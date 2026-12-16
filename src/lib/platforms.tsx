import React from "react";
import {
  Globe,
  Link2,
  Mail,
  MapPin,
  Phone,
  Send,
  Share2,
  Star,
  Youtube,
  Instagram,
  Facebook,
  Linkedin,
  Twitter,
  MessageCircle,
} from "lucide-react";
import { PlatformType } from "@/types";

export interface PlatformMeta {
  id: PlatformType;
  label: string;
  placeholderUrl: string;
  defaultTitle: string;
  brandColor: string;
  brandBg: string;
}

export const PLATFORMS: PlatformMeta[] = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    placeholderUrl: "https://wa.me/919876543210",
    defaultTitle: "WhatsApp Contact",
    brandColor: "#16A34A",
    brandBg: "rgba(22, 163, 74, 0.14)",
  },
  {
    id: "instagram",
    label: "Instagram",
    placeholderUrl: "https://instagram.com/jantaaccessories",
    defaultTitle: "Instagram",
    brandColor: "#E1306C",
    brandBg: "rgba(225, 48, 108, 0.14)",
  },
  {
    id: "google-reviews",
    label: "Google Reviews",
    placeholderUrl: "https://g.page/r/example/review",
    defaultTitle: "Google Reviews",
    brandColor: "#F59E0B",
    brandBg: "rgba(245, 158, 11, 0.14)",
  },
  {
    id: "google-maps",
    label: "Google Maps",
    placeholderUrl: "https://maps.google.com/?q=Janta+Accessories+Phaltan",
    defaultTitle: "Visit Our Shop",
    brandColor: "#EF4444",
    brandBg: "rgba(239, 68, 68, 0.14)",
  },
  {
    id: "facebook",
    label: "Facebook",
    placeholderUrl: "https://facebook.com/jantaaccessories",
    defaultTitle: "Facebook Page",
    brandColor: "#1877F2",
    brandBg: "rgba(24, 119, 242, 0.14)",
  },
  {
    id: "youtube",
    label: "YouTube",
    placeholderUrl: "https://youtube.com/@jantaaccessories",
    defaultTitle: "YouTube Channel",
    brandColor: "#FF0000",
    brandBg: "rgba(255, 0, 0, 0.12)",
  },
  {
    id: "telegram",
    label: "Telegram",
    placeholderUrl: "https://t.me/jantaaccessories",
    defaultTitle: "Telegram Updates",
    brandColor: "#0EA5E9",
    brandBg: "rgba(14, 165, 233, 0.14)",
  },
  {
    id: "website",
    label: "Website",
    placeholderUrl: "https://otosolutions.in",
    defaultTitle: "Official Website",
    brandColor: "#6366F1",
    brandBg: "rgba(99, 102, 241, 0.14)",
  },
  {
    id: "phone",
    label: "Phone Call",
    placeholderUrl: "tel:+919876543210",
    defaultTitle: "Call Shop",
    brandColor: "#10B981",
    brandBg: "rgba(16, 185, 129, 0.14)",
  },
  {
    id: "email",
    label: "Email",
    placeholderUrl: "mailto:contact@jantaaccessories.in",
    defaultTitle: "Email Us",
    brandColor: "#8B5CF6",
    brandBg: "rgba(139, 92, 246, 0.14)",
  },
  {
    id: "twitter",
    label: "X / Twitter",
    placeholderUrl: "https://x.com/jantaaccessories",
    defaultTitle: "Follow on X",
    brandColor: "#0F172A",
    brandBg: "rgba(100, 116, 139, 0.16)",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    placeholderUrl: "https://linkedin.com/company/jantaaccessories",
    defaultTitle: "LinkedIn",
    brandColor: "#0A66C2",
    brandBg: "rgba(10, 102, 194, 0.14)",
  },
  {
    id: "custom",
    label: "Custom URL",
    placeholderUrl: "https://example.com",
    defaultTitle: "Custom Link",
    brandColor: "#64748B",
    brandBg: "rgba(100, 116, 139, 0.14)",
  },
];

export function getPlatformMeta(platform: PlatformType): PlatformMeta {
  return PLATFORMS.find((p) => p.id === platform) ?? PLATFORMS[PLATFORMS.length - 1];
}

export function PlatformIcon({
  platform,
  className = "w-5 h-5",
  style,
}: {
  platform: PlatformType;
  className?: string;
  style?: React.CSSProperties;
}) {
  switch (platform) {
    case "whatsapp":
      return <MessageCircle className={className} style={style} />;
    case "instagram":
      return <Instagram className={className} style={style} />;
    case "facebook":
      return <Facebook className={className} style={style} />;
    case "youtube":
      return <Youtube className={className} style={style} />;
    case "google-reviews":
      return <Star className={className} style={style} />;
    case "google-maps":
      return <MapPin className={className} style={style} />;
    case "website":
      return <Globe className={className} style={style} />;
    case "telegram":
      return <Send className={className} style={style} />;
    case "phone":
      return <Phone className={className} style={style} />;
    case "email":
      return <Mail className={className} style={style} />;
    case "twitter":
      return <Twitter className={className} style={style} />;
    case "linkedin":
      return <Linkedin className={className} style={style} />;
    case "custom":
      return <Link2 className={className} style={style} />;
    default:
      return <Share2 className={className} style={style} />;
  }
}
