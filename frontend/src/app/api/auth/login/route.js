import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Mock login for building the frontend before the backend exists.
// Never active in production, so a deployed site always uses the real API.
const MOCK_LOGIN = process.env.USE_MOCK !== "false" && process.env.NODE_ENV !== "production";
const MOCK_PASSWORD = "Test@1234";
const MOCK_USERS = {
  "patient@test.lk": "CUSTOMER",
  "doctor@test.lk": "DOCTOR",
  "manager@test.lk": "MANAGER",
  "admin@test.lk": "ADMIN",
};

function mockToken(email, role) {
  const part = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 2;
  return `${part({ alg: "none", typ: "JWT" })}.${part({ sub: email, role, exp })}.mock`;
}

function loggedIn(token, role) {
  const response = NextResponse.json({ role }); // the token is never sent to browser JavaScript
  response.cookies.set("mc_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 2, // keep equal to the JWT expiry
  });
  return response;
}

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

  if (MOCK_LOGIN) {
    const role = MOCK_USERS[String(email).trim().toLowerCase()];
    if (role && password === MOCK_PASSWORD) return loggedIn(mockToken(email, role), role);
    return NextResponse.json({ message: "Email or password is incorrect." }, { status: 401 });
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
  return loggedIn(data.token, data.role);
}
