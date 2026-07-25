import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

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

  const pathname = request.nextUrl.pathname;

  // Customer routes (/t/*) don't require auth
  if (pathname.startsWith("/t/")) {
    return supabaseResponse;
  }

  // Login page — redirect to dashboard if already logged in
  if (pathname === "/login") {
    if (user) {
      const role = user.user_metadata?.role;
      const destination = getRoleDashboard(role);
      return NextResponse.redirect(new URL(destination, request.url));
    }
    return supabaseResponse;
  }

  // All other non-customer routes require auth
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Role-based route protection
  const role = user.user_metadata?.role as string | undefined;
  const department = user.user_metadata?.department as string | undefined;

  if (!role) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Check if user is accessing a route allowed for their role
  if (!isRoleAllowed(role, department, pathname)) {
    const destination = getRoleDashboard(role);
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return supabaseResponse;
}

function getRoleDashboard(role: string | undefined): string {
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

function isRoleAllowed(
  role: string,
  department: string | undefined,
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
