import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/launchpad", "/lite", "/billing", "/my-plans", "/dashboard", "/inspections", "/ncr", "/complaints", "/traceability", "/suppliers", "/documents", "/calibration", "/audits", "/training", "/reports", "/settings"];
const AUTH = ["/login", "/signup"];

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // Public marketing pages skip the Supabase round-trip (faster TTFB); session refresh only where auth matters
  if (!PROTECTED.some((p) => path.startsWith(p)) && !AUTH.includes(path) && !path.startsWith("/portal")) return NextResponse.next();
  request.headers.set("x-path", path); // lets the app layout keep /billing reachable for disabled workspaces
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();

  if (!user && PROTECTED.some((p) => path.startsWith(p))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  if (user && AUTH.includes(path)) return NextResponse.redirect(new URL("/dashboard", request.url));
  return response;
}

export const config = {
  matcher: ["/((?!api/cron|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|sw.js|.*\.(?:svg|png|jpg|jpeg|webp|ico|csv)$).*)"],
};
