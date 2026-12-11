"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ROLE_HOME as HOME } from "@/lib/roles";

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const registered = params.get("registered");
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(values.email)) e.email = "Enter a valid email address.";
    if (!values.password) e.password = "Enter your password.";
    return e;
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setFormError("");
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message);
        return;
      }
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
<<<<<<< Updated upstream
      router.push(safeNext ?? HOME[data.role] ?? "/");
=======
      const destination = safeNext ?? HOME[data.role] ?? "/";
      if (data.mustChangePassword) {
        router.push(`/change-password?next=${encodeURIComponent(destination)}`);
      } else {
        router.push(destination);
      }
>>>>>>> Stashed changes
      router.refresh();
    } catch {
      setFormError("Could not reach the server. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  const set = (name) => (ev) => setValues({ ...values, [name]: ev.target.value });

  return (
    <form onSubmit={onSubmit} noValidate className="form">
      {registered && <p className="notice" role="status">Account created. Please log in.</p>}
      <label htmlFor="email">Email</label>
      <input id="email" type="email" autoComplete="email" value={values.email} onChange={set("email")} />
      {errors.email && <p className="field-error">{errors.email}</p>}

      <label htmlFor="password">Password</label>
      <input id="password" type="password" autoComplete="current-password" value={values.password} onChange={set("password")} />
      {errors.password && <p className="field-error">{errors.password}</p>}

      {formError && <p className="form-error" role="alert">{formError}</p>}
      <button type="submit" disabled={loading}>{loading ? "Logging in…" : "Log in"}</button>
    </form>
  );
}
