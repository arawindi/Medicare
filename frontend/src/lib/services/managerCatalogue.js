// Specialisations and rooms for the manager. Runs on the server only.
// USE_MOCK=true (default) fakes the backend; USE_MOCK=false calls Spring Boot.
// Assumed endpoints (confirm with the backend teammate), kind is "specialisations" or "rooms":
//   GET  /api/manager/{kind}        -> [{ id, name, description }]
//   POST /api/manager/{kind}        { name, description }
//   PUT  /api/manager/{kind}/{id}   { name, description }
// A duplicate name should return 409 with { fieldErrors: { name: "..." } }.
import { api } from "@/lib/api";
import * as mock from "@/lib/mock/managerCatalogue";
import { KINDS } from "@/lib/catalogueKinds";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

export async function listCatalogue(kind) {
  if (!USE_MOCK) return api(`/manager/${KINDS[kind].path}`);
  return mock.mockList(kind);
}

export async function saveCatalogueItem(kind, id, values) {
  if (!USE_MOCK) {
    const path = KINDS[kind].path;
    return id == null
      ? api(`/manager/${path}`, { method: "POST", body: values })
      : api(`/manager/${path}/${id}`, { method: "PUT", body: values });
  }
  return mock.mockSave(kind, id, values);
}