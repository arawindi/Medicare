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

  const dob = new Date(v.dateOfBirth);
  if (!v.dateOfBirth || Number.isNaN(dob.getTime())) e.dateOfBirth = "Enter your date of birth.";
  else if (dob > new Date()) e.dateOfBirth = "Date of birth cannot be in the future.";

  if (!v.gender) e.gender = "Select your gender.";
  if (!PHONE.test(v.phone.trim())) e.phone = "Enter a phone number like 0771234567.";
  if (!EMAIL.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (v.address.trim().length < 5) e.address = "Enter your address.";
  if (!PASSWORD.test(v.password)) e.password = "Use 8+ characters with a letter, a number and a symbol.";
  if (v.confirmPassword !== v.password) e.confirmPassword = "Passwords do not match.";
  return e;
}
