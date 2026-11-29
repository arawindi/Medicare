// Fake specialisations and rooms while USE_MOCK=true (kept until the dev server restarts). Fictional data only.
const store = globalThis.__mockManagerCatalogue ?? (globalThis.__mockManagerCatalogue = {
  nextId: 100,
  specialisation: [
    { id: 1, name: "Cardiology", description: "Heart and blood vessels" },
    { id: 2, name: "Dermatology", description: "Skin, hair and nails" },
    { id: 3, name: "General Medicine", description: "" },
    { id: 4, name: "Paediatrics", description: "Children and teenagers" },
  ],
  room: [
    { id: 1, name: "Room 1", description: "Ground floor" },
    { id: 2, name: "Room 2", description: "Ground floor" },
    { id: 3, name: "Room 3", description: "First floor" },
  ],
});

const httpError = (status, message, fieldErrors) => Object.assign(new Error(message), { status, fieldErrors });

export function mockList(kind) {
  return [...store[kind]].sort((a, b) => a.name.localeCompare(b.name));
}

export function mockSave(kind, id, values) {
  const list = store[kind];
  const duplicate = list.some((i) => i.id !== id && i.name.toLowerCase() === values.name.toLowerCase());
  if (duplicate) throw httpError(409, "Already exists.", { name: `A ${kind} with this name already exists.` });
  if (id == null) {
    list.push({ id: store.nextId++, ...values });
    return;
  }
  const item = list.find((i) => i.id === id);
  if (!item) throw httpError(404, "Not found.");
  Object.assign(item, values);
}