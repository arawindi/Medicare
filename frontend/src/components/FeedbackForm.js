"use client";
import { useState } from "react";
import FormField from "./FormField";
import Rating from "./Rating";
import { sendFeedback } from "@/lib/actions/feedback";

export default function FeedbackForm({ appointmentId }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(null);

  async function onSubmit(ev) {
    ev.preventDefault();
    if (rating < 1) {
      setErrors({ rating: "Choose a rating from 1 to 5." });
      return;
    }
    setErrors({});
    setFormError("");
    setLoading(true);
    try {
      const res = await sendFeedback(appointmentId, rating, comment);
      if (res.ok) {
        setSent(res.feedback);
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

  if (sent) {
    return (
      <div aria-live="polite">
        <p><Rating value={sent.rating} /></p>
        {sent.comment && <p>{sent.comment}</p>}
        <p className="muted">Thank you for your feedback.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="form">
      <fieldset className="rating">
        <legend>Rating (1 = poor, 5 = excellent)</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n}>
            <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} /> {n}
          </label>
        ))}
      </fieldset>
      {errors.rating && <p className="field-error">{errors.rating}</p>}

      <FormField
        label="Comment"
        name="comment"
        type="textarea"
        value={comment}
        onChange={(ev) => setComment(ev.target.value)}
        error={errors.comment}
        hint="Optional. You can give feedback once."
        maxLength={500}
      />
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <button type="submit" disabled={loading}>{loading ? "Sending…" : "Send feedback"}</button>
    </form>
  );
}
