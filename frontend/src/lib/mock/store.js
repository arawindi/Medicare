// Remembers what the demo user did while USE_MOCK=true (lives until the dev server restarts).
const store =
<<<<<<< Updated upstream
  globalThis.__mockStore ?? (globalThis.__mockStore = { mine: new Set(), created: [], cancelled: new Set() });
=======
  globalThis.__mockStore ?? (globalThis.__mockStore = { mine: new Set(), created: [], cancelled: new Set(), lastAllocated: new Map() });
store.lastAllocated ??= new Map();
>>>>>>> Stashed changes
store.feedback ??= new Map(); // appointment id -> { rating, comment }
store.notificationsRead ??= false;
store.profile ??= null;

export const mockStore = store;

// Subtracts the demo user's own booking so "numbers left" goes down after booking.
<<<<<<< Updated upstream
export const adjustSession = (s) => ({
  ...s,
  numbersLeft: Math.max(0, s.numbersLeft - (store.mine.has(s.id) ? 1 : 0)),
});
=======
export const adjustSession = (s) => {
  const seededAllocated = Math.max(0, s.maxPatients - s.numbersLeft);
  const allocated = Math.max(seededAllocated, store.lastAllocated.get(s.id) ?? seededAllocated);
  return { ...s, numbersLeft: Math.max(0, s.maxPatients - allocated) };
};
>>>>>>> Stashed changes
