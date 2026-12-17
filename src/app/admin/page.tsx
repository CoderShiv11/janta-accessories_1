import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminAuthError, requireAdminUser } from "@/lib/auth-server";
import { PLATFORM_BRANDING } from "@/lib/branding";
import { getAdminConsoleData } from "@/lib/supabase-data";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Admin Console | ${PLATFORM_BRANDING.name}`,
  description: `${PLATFORM_BRANDING.name} (${PLATFORM_BRANDING.identity}) — Manage shops, independent administrators, smart links, appearance themes, and analytics.`,
};

export default async function AdminPage() {
  let authCtx;
  try {
    authCtx = await requireAdminUser();
  } catch (err) {
    if (err instanceof AdminAuthError && err.status === 403) {
      redirect("/admin/login?error=unauthorized");
    }
    redirect("/admin/login");
  }

  const { shops } = await getAdminConsoleData(
    authCtx.supabase,
    authCtx.role,
    authCtx.user.id
  );

  return (
    <AdminDashboardClient
      initialShops={shops}
      role={authCtx.role}
      adminEmail={authCtx.adminEmail}
    />
  );
}
