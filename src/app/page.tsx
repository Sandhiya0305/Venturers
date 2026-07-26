import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const role = profile?.role;
  switch (role) {
    case "admin":
      redirect("/admin");
    case "reception":
      redirect("/reception");
    case "staff":
      redirect("/staff/floor");
    case "kitchen":
      redirect("/kitchen");
    default:
      redirect("/login");
  }
}
