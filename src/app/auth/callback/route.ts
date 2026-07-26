import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { getDashboardPath } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    try {
      const supabase = await createClient();
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) {
        console.error("[Auth Exchange Error]", exchangeError);
        return NextResponse.redirect(`${origin}/login?error=auth`);
      }

      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error("[Get User Error]", userError);
        return NextResponse.redirect(`${origin}/login?error=auth`);
      }

      // Try to get user profile, but don't fail if it doesn't exist
      let profile = null;
      try {
        const { data, error: profileError } = await supabase
          .from("users")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (!profileError && data) {
          profile = data;
        }
      } catch (err) {
        console.error("[Profile Fetch Error]", err);
        // Continue without profile - user can complete setup on first login
      }

      // Redirect to dashboard if profile exists, otherwise to login
      if (profile?.role) {
        return NextResponse.redirect(`${origin}${getDashboardPath(profile.role)}`);
      }

      // Profile not found, redirect to login
      return NextResponse.redirect(`${origin}/login`);
    } catch (err) {
      console.error("[Auth Callback Error]", err);
      return NextResponse.redirect(`${origin}/login?error=auth`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
