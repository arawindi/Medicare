"use client";
import { useState } from "react";

// Shows a temporary password once. It lives only in the page's memory: it is not saved or logged anywhere.
export default function TemporaryPasswordCard({ password, children }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="card" role="status">
      <p><strong>Temporary password</strong></p>
      <p><code style={{ fontSize: "1.25rem" }}>{password}</code></p>
      <p className="muted">
        It is shown only once. Share it with the user in a safe way. They must change it the first time they log in.
      </p>
      <button type="button" className="secondary" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      {children}
    </div>
  );
}