import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  const { email, password } = body ?? {};
  if (!email || !password) {
    return NextResponse.json({ message: "Enter your email and password." }, { status: 400 });
  }

  let res;
  try {
    res = await fetch(`${process.env.API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "Service unavailable. Try again shortly." }, { status: 502 });
  }

  if (!res.ok) {
    // One general message for wrong credentials; 423 = locked after 5 failures (assumed backend code)
    if (res.status === 423) {
      return NextResponse.json({ message: "Account locked. Try again in 15 minutes." }, { status: 423 });
    }
    return NextResponse.json({ message: "Email or password is incorrect." }, { status: 401 });
  }

  const data = await res.json(); // assumed: { token, role }
  const response = NextResponse.json({ role: data.role }); // token is never sent to the browser JS
  response.cookies.set("mc_token", data.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 2, // keep equal to the JWT expiry
  });
  return response;
}
