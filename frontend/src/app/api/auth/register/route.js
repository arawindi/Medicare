import { NextResponse } from "next/server";
import { mockRegisterCustomer } from "@/lib/mock/auth";

export const runtime = "nodejs";

const MOCK_REGISTER = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
const NIC = /^(\d{9}[VvXx]|\d{12})$/;
const PHONE = /^07\d{8}$/;
const EMAIL = /^\S+@\S+\.\S+$/;
const PASSWORD = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const fullName = String(body?.fullName ?? "").trim();
  const nic = String(body?.nic ?? "").trim();
  const dateOfBirth = String(body?.dateOfBirth ?? "").trim();
  const gender = String(body?.gender ?? "").trim();
  const phone = String(body?.phone ?? "").trim();
  const email = String(body?.email ?? "").trim();
  const address = String(body?.address ?? "").trim();
  const password = String(body?.password ?? "");

  const errors = {};
  if (fullName.length < 3) errors.fullName = "Enter your full name.";
  if (!NIC.test(nic)) errors.nic = "Enter a valid NIC (9 digits + V/X, or 12 digits).";
  const parsedDob = new Date(dateOfBirth + "T00:00:00Z");
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateOfBirth) ||
      Number.isNaN(parsedDob.getTime()) || parsedDob.toISOString().slice(0, 10) !== dateOfBirth) {
    errors.dateOfBirth = "Enter a valid date of birth.";
  } else if (dateOfBirth > new Date().toISOString().slice(0, 10)) {
    errors.dateOfBirth = "Date of birth cannot be in the future.";
  }
  if (!["MALE", "FEMALE", "OTHER"].includes(gender)) errors.gender = "Select your gender.";
  if (!PHONE.test(phone)) errors.phone = "Enter a phone number like 0771234567.";
  if (!EMAIL.test(email)) errors.email = "Enter a valid email address.";
  if (address.length < 5) errors.address = "Enter your address.";
  if (!PASSWORD.test(password)) errors.password = "Use 8+ characters with a letter, a number and a symbol.";
  if (Object.keys(errors).length) {
    return NextResponse.json({ message: "Validation failed", fieldErrors: errors, errors }, { status: 400 });
  }

  if (MOCK_REGISTER) {
    try {
      mockRegisterCustomer({ email, password });
      return NextResponse.json({ role: "CUSTOMER", mustChangePassword: false }, { status: 201 });
    } catch (error) {
      return NextResponse.json(
        { message: error.message, fieldErrors: error.fieldErrors, errors: error.fieldErrors },
        { status: error.status ?? 409 }
      );
    }
  }

  let res;
  try {
    res = await fetch(`${process.env.API_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "Service unavailable. Try again shortly." }, { status: 502 });
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    return NextResponse.json(data ?? { message: "Registration failed." }, { status: res.status });
  }
  // Registration is followed by a separate login; never expose the backend JWT to browser JavaScript.
  return NextResponse.json({ role: "CUSTOMER", mustChangePassword: false }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
