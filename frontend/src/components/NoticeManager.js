"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
import { validateNotice } from "@/lib/noticeRules";
import { saveManagerNotice, setManagerNoticeStatus } from "@/lib/actions/managerNotices";
import { formatDateTime } from "@/lib/format";

const blank = { title: "", message: "" };

// Publish, edit, hide and show hospital notices. The public Notices page lists only published ones.
export default function NoticeManager({ notices }) {
  const router = useRouter();
  const [editing, setEditing] = useState(null); // null, "new", or the id being edited
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [listError, setListError] = useState("");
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
    const { errors: found } = validateNotice(values);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const res = await saveManagerNotice(editing === "new" ? null : editing, values);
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

  async function toggle(notice) {
    setListError("");
    setLoading(true);
    try {
      const res = await setManagerNoticeStatus(notice.id, notice.status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED");
      if (res.ok) router.refresh();
      else setListError(res.message ?? "Something went wrong.");
    } catch {
      setListError("Could not reach the server. Try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      {editing === null && <button type="button" onClick={() => open("new", blank)}>Add notice</button>}

      {editing !== null && (
        <form onSubmit={onSubmit} noValidate className="card form">
          <h2>{editing === "new" ? "Publish a notice" : "Edit notice"}</h2>
          <FormField label="Title" name="title" value={values.title} onChange={setValue("title")} error={errors.title} maxLength={120} />
          <FormField label="Notice text" name="message" type="textarea" value={values.message} onChange={setValue("message")} error={errors.message} maxLength={2000} />
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <button type="submit" disabled={loading}>{loading ? "Saving…" : editing === "new" ? "Publish" : "Save"}</button>
          <button type="button" className="secondary" onClick={() => setEditing(null)} disabled={loading}>Cancel</button>
        </form>
      )}

      {listError && <p className="form-error" role="alert">{listError}</p>}

      {notices.length === 0 ? (
        <p>No notices yet. Publish the first one.</p>
      ) : (
        <div className="stack">
          {notices.map((n) => (
            <article key={n.id} className="card">
              <h3>{n.title}</h3>
              <p>
                <span className="badge">{n.status === "PUBLISHED" ? "Published" : "Hidden"}</span>{" "}
                <span className="muted">{formatDateTime(n.publishedAt)}</span>
              </p>
              <p style={{ whiteSpace: "pre-wrap" }}>{n.message}</p>
              <div className="session-row">
                <button type="button" className="secondary" onClick={() => open(n.id, { title: n.title, message: n.message })}>
                  Edit
                </button>
                <button type="button" className="secondary" disabled={loading} onClick={() => toggle(n)}>
                  {n.status === "PUBLISHED" ? "Hide" : "Show"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}