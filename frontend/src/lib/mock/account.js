// Fictional sample data for notices, notifications and the demo patient profile.
import { daysFromToday, hoursAgo } from "@/lib/mock/dates";

export const NOTICES = [
  { id: 1, title: "Cardiology clinic moves to Room 7", body: "From 1 December the cardiology clinic will be held in Room 7 on the second floor. Please follow the signs from the main lobby.", publishedAt: daysFromToday(-1) },
  { id: 2, title: "Online consultations now open on Fridays", body: "Several doctors now offer online consultations on Friday evenings. Book through MediChannel and join from your phone or computer.", publishedAt: daysFromToday(-4) },
  { id: 3, title: "Reception hours during the festive season", body: "The reception desk is open from 7.00 AM to 7.00 PM, Monday to Saturday. Sessions on public holidays are shown on each doctor’s page.", publishedAt: daysFromToday(-10) },
  { id: 4, title: "Please arrive 20 minutes early", body: "Patients booked for a physical examination should check in at reception at least 20 minutes before their estimated time.", publishedAt: daysFromToday(-17) },
];

export const NOTIFICATIONS = [
  { id: 1, type: "CALLED", message: "Your number 7 has been called. Please go to Room 1.", createdAt: hoursAgo(1), read: false },
  { id: 2, type: "THREE_AWAY", message: "You are 3 numbers away in Dr. Kasun Wickramasinghe’s session.", createdAt: hoursAgo(1.3), read: false },
  { id: 3, type: "DELAYED", message: "Dr. Sanduni Jayawardena’s session is delayed by 30 minutes.", createdAt: hoursAgo(20), read: true },
  { id: 4, type: "CANCELLED", message: "Dr. Tharindu Abeysekera’s session was cancelled. Your appointment has been cancelled.", createdAt: hoursAgo(50), read: true },
  { id: 5, type: "CONSULTATION_STARTED", message: "Dr. Nimali Fernando has started your online consultation. Join now.", createdAt: hoursAgo(96), read: true },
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
