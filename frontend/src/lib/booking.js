// Booking rules the page can check early to give quick feedback.
// Spring Boot enforces every rule again (BR-03, BR-04, BR-05), so these only improve the experience.

// BR-05: booking closes 1 hour before a physical session and 30 minutes before an online session
export function bookingClosesAt(session) {
  const start = new Date(`${session.date}T${session.startTime.slice(0, 5)}:00+05:30`);
  const minutes = session.type === "ONLINE" ? 30 : 60;
  return new Date(start.getTime() - minutes * 60 * 1000);
}

// Returns a message when the session cannot be booked, or null when it can.
export function bookingBlockedReason(session, now = new Date()) {
  if (session.status !== "SCHEDULED" && session.status !== "OPEN") {
    return "This session is not open for booking.";
  }
  if (session.numbersLeft <= 0) return "This session is fully booked.";
  if (now >= bookingClosesAt(session)) {
    return "Booking is closed for this session. It closes 1 hour before a physical session and 30 minutes before an online session.";
  }
  return null;
}

export const ACTIVE_STATUSES = ["BOOKED", "ARRIVED", "IN_CONSULTATION"];

// BR-07: an unpaid appointment can be cancelled until 3 hours before the session.
// Returns a message when it cannot be cancelled, or null when it can (the server checks again).
export function cancelBlockedReason(appointment, now = new Date()) {
  if (appointment.status !== "BOOKED") return "Only booked appointments can be cancelled.";
  if (appointment.paymentStatus === "PAID") return "Paid appointments cannot be cancelled online.";
  const s = appointment.session;
  const start = new Date(`${s.date}T${s.startTime.slice(0, 5)}:00+05:30`);
  if (now >= new Date(start.getTime() - 3 * 60 * 60 * 1000)) {
    return "Appointments can only be cancelled until 3 hours before the session.";
  }
  return null;
}
