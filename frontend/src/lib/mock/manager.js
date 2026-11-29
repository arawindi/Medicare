// Fake manager dashboard numbers while USE_MOCK=true. Fictional data only.
// In the real system the backend calculates every number with SQL or JPA queries.
import { todayColombo } from "@/lib/today";

function daysAgo(today, n) {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export function mockManagerDashboard() {
  const today = todayColombo();
  const counts = [31, 28, 35, 22, 40, 37, 26];

  return {
    todaySessions: [
      { id: 301, doctorName: "Dr. Nimali Fernando", specialisation: "Cardiology", startTime: "09:00", endTime: "12:00", type: "PHYSICAL", room: "Room 3", status: "IN_PROGRESS", nowServing: 4, bookedCount: 9, maxPatients: 12 },
      { id: 302, doctorName: "Dr. Kasun Rathnayake", specialisation: "Paediatrics", startTime: "14:00", endTime: "17:00", type: "PHYSICAL", room: "Room 1", status: "OPEN", nowServing: null, bookedCount: 6, maxPatients: 15 },
      { id: 303, doctorName: "Dr. Ayesha Mendis", specialisation: "Dermatology", startTime: "18:00", endTime: "20:00", type: "ONLINE", room: null, status: "SCHEDULED", nowServing: null, bookedCount: 3, maxPatients: 8 },
      { id: 304, doctorName: "Dr. Suresh Wickramasinghe", specialisation: "General Medicine", startTime: "07:00", endTime: "09:00", type: "PHYSICAL", room: "Room 2", status: "COMPLETED", nowServing: null, bookedCount: 10, maxPatients: 10 },
    ],
    report: {
      appointmentsPerDay: counts.map((count, i) => ({ date: daysAgo(today, 6 - i), count })),
      physicalCount: 164,
      onlineCount: 55,
      noShowRate: 6.4,
      revenue: 875000,
      topDoctors: [
        { name: "Dr. Nimali Fernando", appointments: 58 },
        { name: "Dr. Kasun Rathnayake", appointments: 47 },
        { name: "Dr. Ayesha Mendis", appointments: 39 },
      ],
      ratings: [
        { doctorName: "Dr. Nimali Fernando", average: 4.8, count: 21 },
        { doctorName: "Dr. Kasun Rathnayake", average: 4.5, count: 17 },
        { doctorName: "Dr. Ayesha Mendis", average: 4.2, count: 9 },
      ],
    },
  };
}