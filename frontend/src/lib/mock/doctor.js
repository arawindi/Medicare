// Fake sessions for the demo doctor (doctor@test.lk is Dr. Nimali Fernando, id 1).
// Fictional data only. Two sessions use today's date so the "Today" section always has something to show.
import { SESSIONS } from "@/lib/mock/catalogue";
import { todayColombo } from "@/lib/today";

const DEMO_DOCTOR_ID = 1;

export function mockDoctorSessions() {
  const today = todayColombo();

  const fromCatalogue = SESSIONS.filter((s) => s.doctorId === DEMO_DOCTOR_ID).map((s) => ({
    id: s.id,
    date: s.date,
    startTime: s.startTime,
    endTime: s.endTime,
    type: s.type,
    room: s.room,
    status: s.status,
    maxPatients: s.maxPatients,
    bookedCount: s.maxPatients - s.numbersLeft,
    nowServing: null,
  }));

  return [
    { id: 201, date: today, startTime: "09:00", endTime: "12:00", type: "PHYSICAL", room: "Room 3", status: "IN_PROGRESS", maxPatients: 12, bookedCount: 9, nowServing: 4 },
    { id: 202, date: today, startTime: "18:00", endTime: "20:00", type: "ONLINE", room: null, status: "OPEN", maxPatients: 8, bookedCount: 3, nowServing: null },
    { id: 203, date: "2026-11-18", startTime: "17:00", endTime: "20:00", type: "PHYSICAL", room: "Room 3", status: "COMPLETED", maxPatients: 12, bookedCount: 12, nowServing: null },
    ...fromCatalogue,
  ];
}