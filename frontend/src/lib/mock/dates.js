// Dates for the mock data, worked out from today (Sri Lanka time) so the demo never goes out of date.
const DAY = 24 * 60 * 60 * 1000;

// Today plus n days as "YYYY-MM-DD" (n can be negative).
export function daysFromToday(n = 0) {
  const colombo = new Date(Date.now() + 5.5 * 60 * 60 * 1000 + n * DAY);
  return colombo.toISOString().slice(0, 10);
}

// A timestamp this many hours in the past.
export const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
