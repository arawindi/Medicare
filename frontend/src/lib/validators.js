// Client-side checks that mirror business rule BR-10.
// The server repeats every check; these only give the user quick feedback.
const NIC = /^(\d{9}[VvXx]|\d{12})$/;
const PHONE = /^07\d{8}$/;
const EMAIL = /^\S+@\S+\.\S+$/;
const PASSWORD = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export function validateRegister(v) {
  const e = {};
  if (v.fullName.trim().length < 3) e.fullName = "Enter your full name.";
  if (!NIC.test(v.nic.trim())) e.nic = "Enter a valid NIC (9 digits + V/X, or 12 digits).";

  const dateText = String(v.dateOfBirth ?? "");
  const dob = new Date(dateText + "T00:00:00Z");
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateText) || Number.isNaN(dob.getTime()) || dob.toISOString().slice(0, 10) !== dateText) {
    e.dateOfBirth = "Enter a valid date of birth.";
  } else if (dateText > new Date().toISOString().slice(0, 10)) {
    e.dateOfBirth = "Date of birth cannot be in the future.";
  }

  if (!["MALE", "FEMALE", "OTHER"].includes(v.gender)) e.gender = "Select your gender.";
  if (!PHONE.test(v.phone.trim())) e.phone = "Enter a phone number like 0771234567.";
  if (!EMAIL.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (v.address.trim().length < 5) e.address = "Enter your address.";
  if (!PASSWORD.test(v.password)) e.password = "Use 8+ characters with a letter, a number and a symbol.";
  if (v.confirmPassword !== v.password) e.confirmPassword = "Passwords do not match.";
  return e;
}

export function validateProfile(v) {
  const e = {};
  if (v.fullName.trim().length < 3) e.fullName = "Enter your full name.";
  if (!PHONE.test(v.phone.trim())) e.phone = "Enter a phone number like 0771234567.";
  if (!EMAIL.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (v.address.trim().length < 5) e.address = "Enter your address.";
  return e;
}

export function validatePasswordChange(v) {
  const e = {};
  if (!v.currentPassword) e.currentPassword = "Enter your current password.";
  if (!PASSWORD.test(v.newPassword)) e.newPassword = "Use 8+ characters with a letter, a number and a symbol.";
  else if (v.newPassword === v.currentPassword) e.newPassword = "Choose a different password from your current one.";
  if (v.confirmPassword !== v.newPassword) e.confirmPassword = "Passwords do not match.";
  return e;
}
