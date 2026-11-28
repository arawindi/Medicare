// Fake doctor profiles while USE_MOCK=true (kept until the dev server restarts).
// Fictional people and made-up SLMC numbers only.
import { mockList } from "@/lib/mock/managerCatalogue";

const store = globalThis.__mockManagerDoctors ?? (globalThis.__mockManagerDoctors = {
  nextId: 100,
  doctors: [
    { id: 1, fullName: "Dr. Nimali Fernando", slmcNumber: "24680", specialisationId: 1, qualifications: "MBBS, MD (Cardiology)", fee: 3500, bio: "Consultant cardiologist." },
    { id: 2, fullName: "Dr. Kasun Rathnayake", slmcNumber: "31572", specialisationId: 4, qualifications: "MBBS, DCH", fee: 3000, bio: "" },
    { id: 3, fullName: "Dr. Ayesha Mendis", slmcNumber: "28841", specialisationId: 2, qualifications: "MBBS, MD (Dermatology)", fee: 3200, bio: "" },
    { id: 4, fullName: "Dr. Suresh Wickramasinghe", slmcNumber: "19057", specialisationId: 3, qualifications: "MBBS", fee: 2500, bio: "" },
  ],
});

const httpError = (status, message, fieldErrors) => Object.assign(new Error(message), { status, fieldErrors });

// The real API returns specialisationName too.
const withName = (d) => ({
  ...d,
  specialisationName: mockList("specialisation").find((s) => s.id === d.specialisationId)?.name ?? "Unknown",
});

export function mockListDoctors() {
  return store.doctors.map(withName).sort((a, b) => a.fullName.localeCompare(b.fullName));
}

export function mockGetDoctor(id) {
  const doctor = store.doctors.find((d) => String(d.id) === String(id));
  if (!doctor) throw httpError(404, "Doctor not found.");
  return withName(doctor);
}

export function mockSaveDoctor(id, values) {
  if (store.doctors.some((d) => String(d.id) !== String(id) && d.slmcNumber === values.slmcNumber)) {
    throw httpError(409, "Already exists.", { slmcNumber: "A doctor with this SLMC number already exists." });
  }
  if (id == null) {
    store.doctors.push({ id: store.nextId++, ...values });
    return;
  }
  const doctor = store.doctors.find((d) => String(d.id) === String(id));
  if (!doctor) throw httpError(404, "Doctor not found.");
  Object.assign(doctor, values);
}