import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { Database } from "@/types/database.types";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient<Database>(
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
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Fetch current authenticated user from session JWT
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // Define route protection boundaries
  const isLoginPage = pathname === "/login";
  const isAdminRoute =
    pathname.startsWith("/menu") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/staff") ||
    pathname.startsWith("/inventory");
  const isProtectedRoute =
    pathname.startsWith("/pos") ||
    pathname.startsWith("/kitchen") ||
    pathname.startsWith("/orders") ||
    isAdminRoute;

  // 1. Unauthenticated user trying to access protected routes -> Redirect to /login
  if (!user && isProtectedRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  // 2. Authenticated user checks (Account status & RBAC)
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, role_id, is_active")
      .eq("id", user.id)
      .single();

    // Check if account is locked / inactive
    if (profile && profile.is_active === false) {
      if (isProtectedRoute) {
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        url.searchParams.set("error", "account_locked");
        return NextResponse.redirect(url);
      }
      return response;
    }

    // Active user visiting /login -> Redirect to dashboard (Admin) or POS (Staff)
    if (isLoginPage) {
      const url = request.nextUrl.clone();
      url.pathname = profile?.role === "admin" ? "/dashboard" : "/pos";
      return NextResponse.redirect(url);
    }

    // 3. For non-admin staff accessing admin routes: check module permissions
    if (isAdminRoute && profile && profile.role !== "admin") {
      // Map route prefix to module key
      const moduleMap: Record<string, string> = {
        "/staff/shifts": "shifts",
        "/staff/attendance": "shifts",
        "/staff/drawer-shifts": "cash_drawer",
        "/menu": "menu",
        "/dashboard": "reports",
        "/staff": "staff",
        "/inventory": "inventory",
      };

      const matchedModule = Object.entries(moduleMap).find(([route]) =>
        pathname.startsWith(route)
      )?.[1];

      if (matchedModule) {
        // Resolve role_id if not already stored on profile
        let resolvedRoleId = profile.role_id ?? null;
        if (!resolvedRoleId) {
          const { data: roleData } = await supabase
            .from("roles")
            .select("id")
            .eq("code", profile.role)
            .maybeSingle();
          resolvedRoleId = roleData?.id ?? null;
        }

        // Check role_permissions and user_permissions in parallel
        const [rolePermRes, userPermRes] = await Promise.all([
          resolvedRoleId
            ? supabase
                .from("role_permissions")
                .select("module")
                .eq("role_id", resolvedRoleId)
                .eq("module", matchedModule)
                .eq("action", "view")
                .maybeSingle()
            : Promise.resolve({ data: null }),
          supabase
            .from("user_permissions")
            .select("module")
            .eq("user_id", user.id)
            .eq("module", matchedModule)
            .eq("action", "view")
            .maybeSingle(),
        ]);

        const hasAccess = !!(rolePermRes.data || userPermRes.data);

        if (!hasAccess) {
          const url = request.nextUrl.clone();
          url.pathname = "/pos";
          return NextResponse.redirect(url);
        }
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
