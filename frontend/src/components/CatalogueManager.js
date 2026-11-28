"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
import { KINDS, validateCatalogue } from "@/lib/catalogueKinds";
import { saveItem } from "@/lib/actions/managerCatalogue";

const blank = { name: "", description: "" };

// List with add and edit for a simple catalogue (specialisations or rooms). Nothing is deleted (BR-11).
export default function CatalogueManager({ kind, items }) {
  const router = useRouter();
  const labels = KINDS[kind];
  const [editing, setEditing] = useState(null); // null, "new", or the id being edited
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const setValue = (name) => (ev) => setValues({ ...values, [name]: ev.target.value });

  function open(target, initial) {
    setEditing(target);
    setValues(initial);
    setErrors({});
    setFormError("");
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    const { errors: found } = validateCatalogue(values, kind);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const res = await saveItem(kind, editing === "new" ? null : editing, values);
      if (res.ok) {
        setEditing(null);
        router.refresh();
      } else {
        setErrors(res.fieldErrors ?? {});
        setFormError(res.message ?? "");
      }
    } catch {
      setFormError("Could not reach the server. Try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      {editing === null && (
        <button type="button" onClick={() => open("new", blank)}>Add {labels.singular}</button>
      )}

      {editing !== null && (
        <form onSubmit={onSubmit} noValidate className="card form">
          <h2>{editing === "new" ? `Add ${labels.singular}` : `Edit ${labels.singular}`}</h2>
          <FormField label="Name" name="name" value={values.name} onChange={setValue("name")} error={errors.name} maxLength={60} />
          <FormField
            label={labels.descriptionLabel}
            name="description"
            value={values.description}
            onChange={setValue("description")}
            error={errors.description}
            maxLength={200}
          />
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <button type="submit" disabled={loading}>{loading ? "Saving…" : "Save"}</button>
          <button type="button" className="secondary" onClick={() => setEditing(null)} disabled={loading}>Cancel</button>
        </form>
      )}

      {items.length === 0 ? (
        <p>No {labels.plural.toLowerCase()} yet. Add the first one.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>{labels.descriptionLabel}</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.description || "–"}</td>
                  <td>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => open(item.id, { name: item.name, description: item.description ?? "" })}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}