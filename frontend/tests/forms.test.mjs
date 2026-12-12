import test from "node:test";
import assert from "node:assert/strict";
import { validateRegister, validateProfile, validatePasswordChange } from "../src/lib/validators.js";
import { validateStaffAccount } from "../src/lib/adminRules.js";
import { validateNotice } from "../src/lib/noticeRules.js";
import { validateWalkIn, validatePayment } from "../src/lib/receptionRules.js";

const registration = () => ({
  fullName: "Example User",
  nic: "200012345678",
  dateOfBirth: "2000-01-01",
  gender: "OTHER",
  phone: "0770000000",
  email: "example@example.invalid",
  address: "Example Street",
  password: "Example!123",
  confirmPassword: "Example!123"
});

test("registration accepts correctly formatted fictional data", () => {
  assert.deepEqual(validateRegister(registration()), {});
});
test("registration rejects malformed NIC, phone, email and mismatched passwords", () => {
  const errors = validateRegister({...registration(),nic:"bad",phone:"123",email:"invalid",confirmPassword:"different"});
  for (const field of ["nic","phone","email","confirmPassword"]) assert.ok(errors[field], field);
});
test("registration rejects invalid calendar dates", () => {
  for (const dateOfBirth of ["2025-02-30", "2023-13-01", "2020-00-01", "2100-01-01"]) {
    assert.ok(validateRegister({...registration(),dateOfBirth}).dateOfBirth, dateOfBirth);
  }
});
test("registration does not accept invalid gender enum", () => {
  assert.ok(validateRegister({...registration(),gender:"INVALID"}).gender);
});
test("profile enforces contact validation", () => {
  const v = validateProfile({...registration(),email:"bad",phone:"bad"});
  assert.ok(v.email && v.phone);
});
test("password change enforces complexity and confirmation", () => {
  const v = validatePasswordChange({currentPassword:"Existing!12",newPassword:"weak",confirmPassword:"mismatch"});
  assert.ok(v.newPassword && v.confirmPassword);
});
test("staff accounts restrict roles", () => {
  assert.ok(validateStaffAccount({fullName:"Example",email:"example@example.invalid",role:"ADMIN"}).errors.role);
});
test("notices enforce meaningful title and body", () => {
  assert.ok(validateNotice({title:"x",message:"bad"}).errors.title);
  assert.ok(validateNotice({title:"Valid title",message:"x"}).errors.message);
});
test("walk-in and payment validate required fields", () => {
  assert.ok(validateWalkIn({}).errors.sessionId);
  assert.ok(validatePayment({status:"PAID",method:""}).errors.method);
});
