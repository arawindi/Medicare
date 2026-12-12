// Remembers what the demo user did while USE_MOCK=true (lives until the dev server restarts).
const store =
  globalThis.__mockStore ?? (globalThis.__mockStore = { mine: new Set(), created: [], cancelled: new Set(), lastAllocated: new Map() });
store.lastAllocated ??= new Map();
store.feedback ??= new Map(); // appointment id -> { rating, comment }
store.notificationsRead ??= false;
store.profile ??= null;

export const mockStore = store;

// Subtracts the demo user's own booking so "numbers left" goes down after booking.
export const adjustSession = (s) => {
  const seededAllocated = Math.max(0, s.maxPatients - s.numbersLeft);
  const allocated = Math.max(seededAllocated, store.lastAllocated.get(s.id) ?? seededAllocated);
  return { ...s, numbersLeft: Math.max(0, s.maxPatients - allocated) };
};
