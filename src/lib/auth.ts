import type { SupabaseClient } from "@supabase/supabase-js";

export type DashboardRole = "admin" | "reception" | "staff" | "kitchen";

export interface UserProfile {
  id: string;
  role: DashboardRole;
  department: "reception" | "floor" | "kitchen" | null;
  name: string;
  email: string;
}

export async function getUserProfile(supabase: SupabaseClient) {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("id, role, department, name, email")
    .eq("id", user.id)
    .maybeSingle();

  return profile as UserProfile | null;
}

export function getDashboardPath(role: DashboardRole | undefined): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "reception":
      return "/reception";
    case "staff":
      return "/staff/floor";
    case "kitchen":
      return "/kitchen";
    default:
      return "/login";
  }
}

export function isRoleAllowed(
  role: DashboardRole,
  department: UserProfile["department"],
  pathname: string
): boolean {
  switch (role) {
    case "admin":
      return pathname.startsWith("/admin");
    case "reception":
      return pathname.startsWith("/reception");
    case "staff":
      return pathname.startsWith("/staff");
    case "kitchen":
      return pathname.startsWith("/kitchen");
    default:
      return false;
  }
}
