// Fake hospital notices while USE_MOCK=true (kept until the dev server restarts).
// Separate from the public notices page for now: the real backend feeds both.
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

const store = globalThis.__mockManagerNotices ?? (globalThis.__mockManagerNotices = {
  nextId: 100,
  notices: [
    { id: 1, title: "Visiting hours during the holiday week", message: "The hospital reception stays open from 7.00 am to 8.00 pm all week.", status: "PUBLISHED", publishedAt: daysAgo(2) },
    { id: 2, title: "New online consultations", message: "Patients can now book online consultations with selected doctors.", status: "PUBLISHED", publishedAt: daysAgo(9) },
    { id: 3, title: "Car park closed on Saturday", message: "The car park is closed for repairs on Saturday morning.", status: "HIDDEN", publishedAt: daysAgo(20) },
  ],
});

const httpError = (status, message) => Object.assign(new Error(message), { status });

function find(id) {
  const notice = store.notices.find((n) => String(n.id) === String(id));
  if (!notice) throw httpError(404, "Notice not found.");
  return notice;
}

export function mockListNotices() {
  return store.notices.map((n) => ({ ...n })).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function mockSaveNotice(id, values) {
  if (id == null) {
    store.notices.push({ id: store.nextId++, ...values, status: "PUBLISHED", publishedAt: new Date().toISOString() });
    return;
  }
  Object.assign(find(id), values);
}

export function mockSetNoticeStatus(id, status) {
  find(id).status = status;
}