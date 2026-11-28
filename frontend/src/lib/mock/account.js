// Fictional sample data for notices, notifications and the demo patient profile.
export const NOTICES = [
  { id: 1, title: "Cardiology clinic moves to Room 7", body: "From 1 December the cardiology clinic will be held in Room 7 on the second floor. Please follow the signs from the main lobby.", publishedAt: "2026-11-21" },
  { id: 2, title: "Online consultations now open on Fridays", body: "Several doctors now offer online consultations on Friday evenings. Book through MediChannel and join from your phone or computer.", publishedAt: "2026-11-18" },
  { id: 3, title: "Reception hours during the festive season", body: "The reception desk is open from 7.00 AM to 7.00 PM, Monday to Saturday. Sessions on public holidays are shown on each doctor’s page.", publishedAt: "2026-11-12" },
  { id: 4, title: "Please arrive 20 minutes early", body: "Patients booked for a physical examination should check in at reception at least 20 minutes before their estimated time.", publishedAt: "2026-11-05" },
];

export const NOTIFICATIONS = [
  { id: 1, type: "CALLED", message: "Your number 7 has been called. Please go to Room 1.", createdAt: "2026-11-22T09:40:00+05:30", read: false },
  { id: 2, type: "THREE_AWAY", message: "You are 3 numbers away in Dr. Kasun Wickramasinghe’s session.", createdAt: "2026-11-22T09:25:00+05:30", read: false },
  { id: 3, type: "DELAYED", message: "Dr. Sanduni Jayawardena’s session on 27 Nov is delayed by 30 minutes.", createdAt: "2026-11-21T16:10:00+05:30", read: true },
  { id: 4, type: "CANCELLED", message: "Dr. Tharindu Abeysekera’s session on 2 Dec was cancelled. Your appointment has been cancelled.", createdAt: "2026-11-20T11:00:00+05:30", read: true },
  { id: 5, type: "CONSULTATION_STARTED", message: "Dr. Nimali Fernando has started your online consultation. Join now.", createdAt: "2026-11-18T17:05:00+05:30", read: true },
];

export const DEMO_PROFILE = {
  fullName: "Kasuni Perera",
  nic: "200012345678",
  dateOfBirth: "2000-05-14",
  gender: "FEMALE",
  phone: "0771234567",
  email: "patient@test.lk",
  address: "25 Temple Road, Colombo 03",
};
