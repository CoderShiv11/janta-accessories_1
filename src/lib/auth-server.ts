import { createClient } from "@/utils/supabase/server";

export class AdminAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = "AdminAuthError";
    this.status = status;
  }
}

export async function requireAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new AdminAuthError(
      "Your admin session has expired or is invalid. Please sign in again.",
      401
    );
  }

  const { data: adminRow, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id, email")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    throw new AdminAuthError(
      `Authorization check failed: ${adminError.message}`,
      500
    );
  }

  if (!adminRow) {
    throw new AdminAuthError(
      "Unauthorized: This account is not registered as a shop administrator.",
      403
    );
  }

  return { supabase, user, adminEmail: adminRow.email || user.email || "" };
}
