import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Forwards browser calls to Spring Boot and adds the token from the HTTP-only cookie.
async function handler(request, { params }) {
  const { path } = await params;
  const token = request.cookies.get("mc_token")?.value;
<<<<<<< Updated upstream
  const url = `${process.env.API_URL}/api/${path.join("/")}${request.nextUrl.search}`;
=======
  const apiBase = String(process.env.API_URL ?? "").replace(/\/+$/, "");
  if (!apiBase) return NextResponse.json({ message: "API_URL is not configured." }, { status: 503 });

  const isSafeMethod = ["GET", "HEAD", "OPTIONS"].includes(request.method);
  const origin = request.headers.get("origin");
  if (!isSafeMethod && origin !== request.nextUrl.origin) {
    return NextResponse.json({ message: "Cross-origin request rejected." }, { status: 403 });
  }

  const url = `${apiBase}/api/${path.join("/")}${request.nextUrl.search}`;
>>>>>>> Stashed changes

  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const init = { method: request.method, headers, cache: "no-store" };
  if (!["GET", "HEAD"].includes(request.method)) init.body = await request.text();

  let res;
  try {
    res = await fetch(url, init);
  } catch {
    return NextResponse.json({ message: "Service unavailable. Try again shortly." }, { status: 502 });
  }

<<<<<<< Updated upstream
  if (res.status === 204) return new NextResponse(null, { status: 204 });
=======
  if (res.status === 204) return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  const publicRead = request.method === "GET" && (
    path[0] === "doctors" || path[0] === "specialisations" || path[0] === "sessions" || path[0] === "notices"
  );
  const cacheControl = publicRead
    ? (res.headers.get("cache-control") ?? "public, max-age=60, stale-while-revalidate=300")
    : "no-store";
>>>>>>> Stashed changes
  return new NextResponse(await res.text(), {
    status: res.status,
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/json",
<<<<<<< Updated upstream
      "Cache-Control": "no-store", // personal data
=======
      "Cache-Control": cacheControl,
>>>>>>> Stashed changes
    },
  });
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
