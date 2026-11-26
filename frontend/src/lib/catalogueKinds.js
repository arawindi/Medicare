// Shared by the specialisation and room screens: labels and one validation used on the client and the server.
export const KINDS = {
  specialisation: { singular: "specialisation", plural: "Specialisations", path: "specialisations", descriptionLabel: "Description" },
  room: { singular: "room", plural: "Rooms", path: "rooms", descriptionLabel: "Location or notes" },
};

export function isKind(kind) {
  return Object.hasOwn(KINDS, kind);
}

export function validateCatalogue(values, kind) {
  const errors = {};
  const name = String(values?.name ?? "").trim();
  const description = String(values?.description ?? "").trim();
  if (name.length < 2 || name.length > 60) errors.name = `Enter a ${KINDS[kind].singular} name (2 to 60 characters).`;
  if (description.length > 200) errors.description = "Use 200 characters or fewer.";
  return { errors, clean: { name, description } };
}