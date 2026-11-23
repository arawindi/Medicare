"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
import { endMyConsultation } from "@/lib/actions/doctorConsultation";

const emptyRow = () => ({ medicine: "", dosage: "", frequency: "", duration: "" });

// Diagnosis summary, advice and prescription. Ending the consultation saves them and makes the chat read-only.
export default function ConsultationNotes({ appointmentId }) {
  const router = useRouter();
  const [values, setValues] = useState({ diagnosis: "", advice: "" });
  const [rows, setRows] = useState([emptyRow()]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  const setValue = (name) => (ev) => setValues({ ...values, [name]: ev.target.value });
  const setRow = (i, name) => (ev) => setRows(rows.map((r, idx) => (idx === i ? { ...r, [name]: ev.target.value } : r)));

  function validate() {
    const e = {};
    const diagnosis = values.diagnosis.trim();
    const advice = values.advice.trim();
    if (diagnosis.length < 5 || diagnosis.length > 1000) e.diagnosis = "Enter a diagnosis summary (5 to 1000 characters).";
    if (advice.length < 5 || advice.length > 1000) e.advice = "Enter advice for the patient (5 to 1000 characters).";
    const filled = rows.filter((r) => r.medicine.trim() || r.dosage.trim() || r.frequency.trim() || r.duration.trim());
    if (filled.some((r) => !r.medicine.trim() || !r.dosage.trim())) e.prescription = "Each medicine needs a name and a dosage.";
    return e;
  }

  function onEnd() {
    const e = validate();
    setErrors(e);
    setFormError("");
    if (Object.keys(e).length === 0) setConfirming(true);
  }

  async function onConfirm() {
    setLoading(true);
    setFormError("");
    try {
      const res = await endMyConsultation(appointmentId, { ...values, prescription: rows });
      if (res.ok) {
        router.refresh();
      } else {
        setErrors(res.fieldErrors ?? {});
        setFormError(res.message ?? "");
        setConfirming(false);
      }
    } catch {
      setFormError("Could not reach the server. Try again shortly.");
      setConfirming(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card" aria-label="Consultation notes">
      <h2>Notes and prescription</h2>
      <p className="muted">Only you and the patient can read these.</p>
      <div className="form">
        <FormField
          label="Diagnosis summary"
          name="diagnosis"
          type="textarea"
          value={values.diagnosis}
          onChange={setValue("diagnosis")}
          error={errors.diagnosis}
          maxLength={1000}
        />
        <FormField
          label="Advice"
          name="advice"
          type="textarea"
          value={values.advice}
          onChange={setValue("advice")}
          error={errors.advice}
          maxLength={1000}
        />

        <fieldset className="stack" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend>Prescription (optional)</legend>
          {rows.map((row, i) => (
            <div key={i} className="search-form">
              <FormField label="Medicine" name={`medicine-${i}`} value={row.medicine} onChange={setRow(i, "medicine")} maxLength={100} />
              <FormField label="Dosage" name={`dosage-${i}`} value={row.dosage} onChange={setRow(i, "dosage")} maxLength={50} />
              <FormField label="Frequency" name={`frequency-${i}`} value={row.frequency} onChange={setRow(i, "frequency")} maxLength={100} />
              <FormField label="Duration" name={`duration-${i}`} value={row.duration} onChange={setRow(i, "duration")} maxLength={50} />
              {rows.length > 1 && (
                <button type="button" className="secondary" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>
                  Remove
                </button>
              )}
            </div>
          ))}
          {errors.prescription && <p className="field-error">{errors.prescription}</p>}
          {rows.length < 20 && (
            <button type="button" className="secondary" onClick={() => setRows([...rows, emptyRow()])}>
              Add medicine
            </button>
          )}
        </fieldset>

        {formError && <p className="form-error" role="alert">{formError}</p>}

        {confirming ? (
          <div className="confirm" role="alertdialog" aria-label="Confirm end of consultation">
            <p>End this consultation? The chat becomes read-only and the patient can read your summary.</p>
            <button type="button" className="danger" onClick={onConfirm} disabled={loading}>
              {loading ? "Ending…" : "Yes, end consultation"}
            </button>
            <button type="button" className="secondary" onClick={() => setConfirming(false)} disabled={loading}>
              Keep going
            </button>
          </div>
        ) : (
          <button type="button" onClick={onEnd}>End consultation</button>
        )}
      </div>
    </section>
  );
}