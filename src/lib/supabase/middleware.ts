import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getDashboardPath, isRoleAllowed } from "@/lib/auth";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            supabaseResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    // If there's an error getting the user, redirect to login
    if (userError || !user) {
      const pathname = request.nextUrl.pathname;
      if (pathname === "/login" || pathname.startsWith("/t/")) {
        return supabaseResponse;
      }
      return NextResponse.redirect(new URL("/login", request.url));
    }

    // Try to fetch user profile, but don't fail if it doesn't exist yet
    let profile = null;
    try {
      const { data, error } = await supabase
        .from("users")
        .select("role, department")
        .eq("id", user.id)
        .maybeSingle();

      if (!error) {
        profile = data;
      }
    } catch {
      // If profile fetch fails, continue without profile
      // User might not have a profile created yet
    }

    const pathname = request.nextUrl.pathname;

    // Customer routes (/t/*) don't require auth
    if (pathname.startsWith("/t/")) {
      return supabaseResponse;
    }

    // Login page — redirect to dashboard if already logged in
    if (pathname === "/login") {
      if (user && profile?.role) {
        const destination = getDashboardPath(profile.role);
        return NextResponse.redirect(new URL(destination, request.url));
      }
      return supabaseResponse;
    }

    // All other non-customer routes require auth
    if (!user) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    // If user doesn't have a profile, redirect to login to complete setup
    if (!profile?.role) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    // Role-based route protection
    const role = profile.role;
    const department = profile.department;

    if (!isRoleAllowed(role, department, pathname)) {
      const destination = getDashboardPath(role);
      return NextResponse.redirect(new URL(destination, request.url));
    }

    return supabaseResponse;
  } catch (error) {
    // If anything goes wrong in middleware, log it and redirect to login
    console.error("[Middleware Error]", error);
    const pathname = request.nextUrl.pathname;
    if (pathname === "/login" || pathname.startsWith("/t/")) {
      return supabaseResponse;
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }
}
