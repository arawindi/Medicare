// Fake data (fictional people only) so the public pages work before the backend is ready.
// Session dates are worked out from today, so the sessions are always in the near future.
import { daysFromToday } from "@/lib/mock/dates";

export const SPECIALISATIONS = [
  { id: 1, name: "Cardiology" },
  { id: 2, name: "Dermatology" },
  { id: 3, name: "General Medicine" },
  { id: 4, name: "Gynaecology" },
  { id: 5, name: "Orthopaedics" },
  { id: 6, name: "Paediatrics" },
];

export const DOCTORS = [
  { id: 1, fullName: "Dr. Nimali Fernando", specialisation: "Cardiology", qualifications: "MBBS, MD (Cardiology)", slmcNumber: "20451", fee: 3500, bio: "Consultant cardiologist with a special interest in heart rhythm problems and preventive care." },
  { id: 2, fullName: "Dr. Kasun Wickramasinghe", specialisation: "General Medicine", qualifications: "MBBS, MD (Medicine)", slmcNumber: "19877", fee: 2500, bio: "Consultant physician treating diabetes, blood pressure and general adult illnesses." },
  { id: 3, fullName: "Dr. Sanduni Jayawardena", specialisation: "Paediatrics", qualifications: "MBBS, DCH, MD (Paediatrics)", slmcNumber: "21034", fee: 3000, bio: "Consultant paediatrician caring for newborns, children and teenagers." },
  { id: 4, fullName: "Dr. Ruwan Senanayake", specialisation: "Dermatology", qualifications: "MBBS, MD (Dermatology)", slmcNumber: "20112", fee: 3200, bio: "Consultant dermatologist for skin, hair and nail conditions." },
  { id: 5, fullName: "Dr. Amaya Gunasekara", specialisation: "Gynaecology", qualifications: "MBBS, MD (O&G)", slmcNumber: "18654", fee: 3800, bio: "Consultant obstetrician and gynaecologist." },
  { id: 6, fullName: "Dr. Tharindu Abeysekera", specialisation: "Orthopaedics", qualifications: "MBBS, MS (Orthopaedics)", slmcNumber: "19320", fee: 4000, bio: "Consultant orthopaedic surgeon for bone, joint and sports injuries." },
];

export const SESSIONS = [
  { id: 101, doctorId: 1, date: daysFromToday(1), startTime: "17:00", endTime: "20:00", type: "PHYSICAL", room: "Room 3", maxPatients: 12, minutesPerPatient: 15, fee: 3500, status: "OPEN", numbersLeft: 5 },
  { id: 102, doctorId: 1, date: daysFromToday(5), startTime: "17:00", endTime: "19:00", type: "ONLINE", room: null, maxPatients: 8, minutesPerPatient: 15, fee: 3000, status: "OPEN", numbersLeft: 5 },
  { id: 103, doctorId: 2, date: daysFromToday(1), startTime: "09:00", endTime: "12:00", type: "PHYSICAL", room: "Room 1", maxPatients: 18, minutesPerPatient: 10, fee: 2500, status: "OPEN", numbersLeft: 11 },
  { id: 104, doctorId: 2, date: daysFromToday(3), startTime: "19:00", endTime: "21:00", type: "ONLINE", room: null, maxPatients: 10, minutesPerPatient: 10, fee: 2000, status: "OPEN", numbersLeft: 0 },
  { id: 105, doctorId: 3, date: daysFromToday(2), startTime: "16:00", endTime: "19:00", type: "PHYSICAL", room: "Room 2", maxPatients: 15, minutesPerPatient: 12, fee: 3000, status: "OPEN", numbersLeft: 9 },
  { id: 106, doctorId: 3, date: daysFromToday(4), startTime: "18:00", endTime: "20:00", type: "ONLINE", room: null, maxPatients: 8, minutesPerPatient: 15, fee: 2500, status: "SCHEDULED", numbersLeft: 3 },
  { id: 107, doctorId: 4, date: daysFromToday(2), startTime: "10:00", endTime: "13:00", type: "PHYSICAL", room: "Room 4", maxPatients: 12, minutesPerPatient: 15, fee: 3200, status: "OPEN", numbersLeft: 7 },
  { id: 108, doctorId: 4, date: daysFromToday(7), startTime: "18:00", endTime: "19:30", type: "ONLINE", room: null, maxPatients: 6, minutesPerPatient: 15, fee: 2800, status: "SCHEDULED", numbersLeft: 6 },
  { id: 109, doctorId: 5, date: daysFromToday(1), startTime: "09:00", endTime: "12:00", type: "PHYSICAL", room: "Room 5", maxPatients: 12, minutesPerPatient: 15, fee: 3800, status: "OPEN", numbersLeft: 2 },
  { id: 110, doctorId: 5, date: daysFromToday(6), startTime: "17:00", endTime: "18:30", type: "ONLINE", room: null, maxPatients: 6, minutesPerPatient: 15, fee: 3300, status: "OPEN", numbersLeft: 4 },
  { id: 111, doctorId: 6, date: daysFromToday(3), startTime: "15:00", endTime: "18:00", type: "PHYSICAL", room: "Room 6", maxPatients: 9, minutesPerPatient: 20, fee: 4000, status: "OPEN", numbersLeft: 4 },
  { id: 112, doctorId: 6, date: daysFromToday(4), startTime: "08:00", endTime: "10:00", type: "PHYSICAL", room: "Room 6", maxPatients: 6, minutesPerPatient: 20, fee: 4000, status: "CANCELLED", numbersLeft: 0 },
];
