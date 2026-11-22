// One reusable form field: label, input (or select/textarea) and the error under it.
export default function FormField({ label, name, value, onChange, error, type = "text", options, hint, ...rest }) {
  const errId = `${name}-error`;
  const common = {
    id: name,
    name,
    value,
    onChange,
    "aria-invalid": error ? "true" : undefined,
    "aria-describedby": error ? errId : undefined,
    ...rest,
  };

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {options ? (
        <select {...common}>
          <option value="">Select…</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea rows={3} {...common} />
      ) : (
        <input type={type} {...common} />
      )}
      {hint && !error && <p className="hint">{hint}</p>}
      {error && <p className="field-error" id={errId}>{error}</p>}
    </div>
  );
}
