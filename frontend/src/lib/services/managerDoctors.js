// Doctor profiles for the manager. Runs on the server only.
// USE_MOCK=true (default) fakes the backend; USE_MOCK=false calls Spring Boot.
// Assumed endpoints (confirm with the backend teammate):
//   GET  /api/manager/doctors        -> [{ id, fullName, slmcNumber, specialisationId, specialisationName, qualifications, fee, bio }]
//   GET  /api/manager/doctors/{id}   -> one doctor (404 if missing)
//   POST /api/manager/doctors        { fullName, slmcNumber, specialisationId, qualifications, fee, bio }
//   PUT  /api/manager/doctors/{id}   same body
// A duplicate SLMC number should return 409 with { fieldErrors: { slmcNumber: "..." } }.
// The login account of a doctor is created by the ADMIN (see the admin pages), not here.
import { api } from "@/lib/api";
import * as mock from "@/lib/mock/managerDoctors";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

const orNull = async (request) => {
  try {
    return await request;
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
};

export async function listDoctors() {
  if (!USE_MOCK) return api("/manager/doctors");
  return mock.mockListDoctors();
}

<<<<<<< Updated upstream
=======
export async function listUnlinkedDoctorAccounts() {
  if (!USE_MOCK) return api("/manager/doctors/unlinked-accounts");
  return []; // Mock mode has no ADMIN-created unlinked accounts.
}

>>>>>>> Stashed changes
export async function getDoctor(id) {
  if (!USE_MOCK) return orNull(api(`/manager/doctors/${id}`));
  return orNull(Promise.resolve().then(() => mock.mockGetDoctor(id)));
}

export async function saveDoctor(id, values) {
  if (!USE_MOCK) {
    return id == null
      ? api("/manager/doctors", { method: "POST", body: values })
      : api(`/manager/doctors/${id}`, { method: "PUT", body: values });
  }
  return mock.mockSaveDoctor(id, values);
}