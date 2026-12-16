import type { Metadata } from "next";
import { getAdminDashboardData } from "@/lib/supabase-data";
import { createClient } from "@/utils/supabase/server";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin Dashboard | Janta Accessories",
  description: "Manage Janta Accessories smart links, shop profile, themes, live preview, and analytics.",
};

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  const { data: adminRow, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !adminRow) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }

  const data = await getAdminDashboardData(supabase);

  return <AdminDashboardClient initialData={data} profileId={data.profile.id} />;
}