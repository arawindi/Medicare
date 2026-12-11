"use server";
import { saveDoctor } from "@/lib/services/managerDoctors";
import { validateDoctorProfile } from "@/lib/doctorProfile";

export async function saveDoctorProfile(id, values) {
<<<<<<< Updated upstream
  const { errors, clean } = validateDoctorProfile(values);
=======
  const { errors, clean } = validateDoctorProfile({ ...values, requireUserAccount: id == null });
>>>>>>> Stashed changes
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  try {
    await saveDoctor(id, clean);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err.status ? err.message : "Could not reach the server. Try again shortly.",
      fieldErrors: err.fieldErrors,
    };
  }
}