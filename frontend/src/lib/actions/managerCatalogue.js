"use server";
import { saveCatalogueItem } from "@/lib/services/managerCatalogue";
import { isKind, validateCatalogue } from "@/lib/catalogueKinds";

export async function saveItem(kind, id, values) {
  if (!isKind(kind)) return { ok: false, message: "Unknown item type." };

  const { errors, clean } = validateCatalogue(values, kind);
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  try {
    await saveCatalogueItem(kind, id, clean);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err.status ? err.message : "Could not reach the server. Try again shortly.",
      fieldErrors: err.fieldErrors,
    };
  }
}