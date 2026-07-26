import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { getDashboardPath } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: profile } = user
        ? await supabase
            .from("users")
            .select("role")
            .eq("id", user.id)
            .maybeSingle()
        : { data: null };
      return NextResponse.redirect(`${origin}${getDashboardPath(profile?.role ?? undefined)}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
