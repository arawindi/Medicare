// Fake appointments for the demo patient. Each one carries a snapshot of its session and doctor.
import { DOCTORS, SESSIONS } from "@/lib/mock/catalogue";
import { daysFromToday } from "@/lib/mock/dates";

const doctorOf = (id) => {
  const d = DOCTORS.find((x) => x.id === id);
  return { id: d.id, fullName: d.fullName, specialisation: d.specialisation };
};

const fromCatalogue = (sessionId) => {
  const s = SESSIONS.find((x) => x.id === sessionId);
  const { id, date, startTime, endTime, type, room, status } = s;
  return { id, date, startTime, endTime, type, room, status, nowServing: null, doctor: doctorOf(s.doctorId) };
};

export const MOCK_APPOINTMENTS = [
  { id: 9001, bookingReference: "MC-2026-K7P2QA", appointmentNumber: 6, estimatedTime: "17:00", status: "BOOKED", paymentStatus: "PENDING", session: fromCatalogue(105) },
  { id: 9002, bookingReference: "MC-2026-X4N8TD", appointmentNumber: 3, estimatedTime: "17:30", status: "BOOKED", paymentStatus: "PENDING", session: fromCatalogue(102) },
  {
    id: 9003, bookingReference: "MC-2026-B9M3ZW", appointmentNumber: 7, estimatedTime: "10:00", status: "ARRIVED", paymentStatus: "PAID",
    session: { id: 113, date: daysFromToday(0), startTime: "09:00", endTime: "12:00", type: "PHYSICAL", room: "Room 1", status: "IN_PROGRESS", nowServing: 4, doctor: doctorOf(2) },
  },
  {
    id: 9004, bookingReference: "MC-2026-F2L6RC", appointmentNumber: 3, estimatedTime: "17:30", status: "COMPLETED", paymentStatus: "PAID",
    session: { id: 114, date: daysFromToday(-4), startTime: "17:00", endTime: "20:00", type: "PHYSICAL", room: "Room 3", status: "COMPLETED", nowServing: null, doctor: doctorOf(1) },
  },
  { id: 9005, bookingReference: "MC-2026-H5V1YE", appointmentNumber: 9, estimatedTime: "11:00", status: "CANCELLED", paymentStatus: "PENDING", session: fromCatalogue(109) },
  {
    id: 9006, bookingReference: "MC-2026-Q8D4VN", appointmentNumber: 2, estimatedTime: "17:15", status: "IN_CONSULTATION", paymentStatus: "PAID",
    session: { id: 115, date: daysFromToday(0), startTime: "17:00", endTime: "19:00", type: "ONLINE", room: null, status: "IN_PROGRESS", nowServing: 2, doctor: doctorOf(1) },
  },
];
