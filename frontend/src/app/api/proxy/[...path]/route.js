import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Forwards browser calls to Spring Boot and adds the token from the HTTP-only cookie.
async function handler(request, { params }) {
  const { path } = await params;
  const token = request.cookies.get("mc_token")?.value;
  const url = `${process.env.API_URL}/api/${path.join("/")}${request.nextUrl.search}`;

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

  if (res.status === 204) return new NextResponse(null, { status: 204 });
  return new NextResponse(await res.text(), {
    status: res.status,
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/json",
      "Cache-Control": "no-store", // personal data
    },
  });
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
