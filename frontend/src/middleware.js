import { NextResponse } from "next/server";
import { decodeJwt } from "@/lib/jwt";

// Only improves the experience. Spring Boot still checks every permission.
const AREA_ROLE = {
  "/patient": "CUSTOMER",
  "/doctor": "DOCTOR",
  "/manager": "MANAGER",
  "/admin": "ADMIN",
};

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const area = Object.keys(AREA_ROLE).find((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!area) return NextResponse.next();

  const claims = decodeJwt(request.cookies.get("mc_token")?.value);
  if (!claims) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (claims.role !== AREA_ROLE[area]) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/patient/:path*", "/doctor/:path*", "/manager/:path*", "/admin/:path*"] };
