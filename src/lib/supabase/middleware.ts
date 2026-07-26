import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getDashboardPath, isRoleAllowed } from "@/lib/auth";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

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
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase
        .from("users")
        .select("role, department")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  const pathname = request.nextUrl.pathname;

  // Customer routes (/t/*) don't require auth
  if (pathname.startsWith("/t/")) {
    return supabaseResponse;
  }

  // Login page — redirect to dashboard if already logged in
  if (pathname === "/login") {
    if (user) {
      const destination = getDashboardPath(profile?.role);
      return NextResponse.redirect(new URL(destination, request.url));
    }
    return supabaseResponse;
  }

  // All other non-customer routes require auth
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Role-based route protection
  const role = profile?.role;
  const department = profile?.department;

  if (!role) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (!isRoleAllowed(role, department, pathname)) {
    const destination = getDashboardPath(role);
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return supabaseResponse;
}
