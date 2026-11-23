// Remembers what the demo user did while USE_MOCK=true (lives until the dev server restarts).
const store =
  globalThis.__mockStore ?? (globalThis.__mockStore = { mine: new Set(), created: [], cancelled: new Set() });
store.feedback ??= new Map(); // appointment id -> { rating, comment }
store.notificationsRead ??= false;
store.profile ??= null;

export const mockStore = store;

// Subtracts the demo user's own booking so "numbers left" goes down after booking.
export const adjustSession = (s) => ({
  ...s,
  numbersLeft: Math.max(0, s.numbersLeft - (store.mine.has(s.id) ? 1 : 0)),
});
