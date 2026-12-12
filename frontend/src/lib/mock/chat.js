// Fictional sample chat for the demo. The doctor's first messages in an active consultation.
import { hoursAgo } from "@/lib/mock/dates";

export const MOCK_MESSAGES = [
  { id: 1, senderRole: "DOCTOR", text: "Hello, how can I help you today?", sentAt: hoursAgo(0.2) },
  { id: 2, senderRole: "PATIENT", text: "Hello doctor, I have had a headache for three days.", sentAt: hoursAgo(0.15) },
  { id: 3, senderRole: "DOCTOR", text: "I am sorry to hear that. Is the pain on one side of your head or all over?", sentAt: hoursAgo(0.1) },
];

// What the simulated doctor says next in demo mode.
export const MOCK_REPLIES = [
  "Thank you. How long does it last each time?",
  "Have you taken any medicine for it?",
  "Please rest and drink plenty of water. I will write your notes shortly.",
];
