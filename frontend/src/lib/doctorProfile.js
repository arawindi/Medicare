// One validation for the doctor profile form, used on the client and again on the server.
// SLMC number format is an assumption (3 to 10 letters or digits): adjust with the team if the rule differs.
export function validateDoctorProfile(values) {
  const errors = {};
  const fullName = String(values?.fullName ?? "").trim();
  const slmcNumber = String(values?.slmcNumber ?? "").trim().toUpperCase();
  const specialisationId = Number(values?.specialisationId);
  const qualifications = String(values?.qualifications ?? "").trim();
  const feeText = String(values?.fee ?? "").trim();
  const bio = String(values?.bio ?? "").trim();
<<<<<<< Updated upstream

=======
  const userId = values?.userId ? Number(values.userId) : null;

  if (values?.requireUserAccount && (!Number.isInteger(userId) || userId <= 0)) {
    errors.userId = "Select the doctor login account created by the administrator.";
  }
>>>>>>> Stashed changes
  if (fullName.length < 3 || fullName.length > 100) errors.fullName = "Enter the doctor's full name (3 to 100 characters).";
  if (!/^[A-Z0-9]{3,10}$/.test(slmcNumber)) errors.slmcNumber = "Enter the SLMC registration number (3 to 10 letters or digits).";
  if (!Number.isInteger(specialisationId) || specialisationId <= 0) errors.specialisationId = "Select a specialisation.";
  if (qualifications.length < 2 || qualifications.length > 200) errors.qualifications = "Enter the qualifications (2 to 200 characters).";
  const fee = Number(feeText);
  if (!/^\d+(\.\d{1,2})?$/.test(feeText) || fee <= 0 || fee > 100000) {
    errors.fee = "Enter a fee in LKR, more than 0 and up to 100000 (at most 2 decimals).";
  }
  if (bio.length > 1000) errors.bio = "Use 1000 characters or fewer.";

<<<<<<< Updated upstream
  return { errors, clean: { fullName, slmcNumber, specialisationId, qualifications, fee, bio } };
=======
  return { errors, clean: { userId, fullName, slmcNumber, specialisationId, qualifications, fee, bio } };
>>>>>>> Stashed changes
}