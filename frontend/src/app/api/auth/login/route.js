import { NextResponse } from "next/server";
<<<<<<< Updated upstream
=======
import { mockFindUser } from "@/lib/mock/auth";
>>>>>>> Stashed changes

export const runtime = "nodejs";

// Mock login for building the frontend before the backend exists.
// Never active in production, so a deployed site always uses the real API.
<<<<<<< Updated upstream
const MOCK_LOGIN = process.env.USE_MOCK !== "false" && process.env.NODE_ENV !== "production";
const MOCK_PASSWORD = "Test@1234";
const MOCK_USERS = {
  "patient@test.lk": "CUSTOMER",
  "doctor@test.lk": "DOCTOR",
  "manager@test.lk": "MANAGER",
  "admin@test.lk": "ADMIN",
};

=======
const MOCK_LOGIN = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes
function mockToken(email, role) {
  const part = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 2;
  return `${part({ alg: "none", typ: "JWT" })}.${part({ sub: email, role, exp })}.mock`;
}

<<<<<<< Updated upstream
function loggedIn(token, role) {
  const response = NextResponse.json({ role }); // the token is never sent to browser JavaScript
=======
function loggedIn(token, role, mustChangePassword = false) {
  const response = NextResponse.json({ role, mustChangePassword }); // the token is never sent to browser JavaScript
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
    const role = MOCK_USERS[String(email).trim().toLowerCase()];
    if (role && password === MOCK_PASSWORD) return loggedIn(mockToken(email, role), role);
=======
    const user = mockFindUser(email);
    if (user && password === user.password) return loggedIn(mockToken(email, user.role), user.role);
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
    // One general message for wrong credentials; 423 = locked after 5 failures (assumed backend code)
    if (res.status === 423) {
      return NextResponse.json({ message: "Account locked. Try again in 15 minutes." }, { status: 423 });
    }
    return NextResponse.json({ message: "Email or password is incorrect." }, { status: 401 });
  }

  const data = await res.json(); // assumed: { token, role }
  return loggedIn(data.token, data.role);
=======
    if (res.status === 423) {
      return NextResponse.json({ message: "Account locked. Try again in 15 minutes." }, { status: 423 });
    }
    if (res.status === 401) {
      return NextResponse.json({ message: "Email or password is incorrect." }, { status: 401 });
    }
    const error = await res.json().catch(() => null);
    return NextResponse.json(
      { message: error?.message ?? "Login service is temporarily unavailable." },
      { status: res.status >= 400 && res.status < 500 ? res.status : 502 }
    );
  }

  const data = await res.json().catch(() => null);
  const validRoles = ["CUSTOMER", "DOCTOR", "MANAGER", "ADMIN"];
  if (!data?.token || !validRoles.includes(data.role)) {
    return NextResponse.json({ message: "The login service returned an invalid response." }, { status: 502 });
  }
  return loggedIn(data.token, data.role, Boolean(data.mustChangePassword));
>>>>>>> Stashed changes
}
