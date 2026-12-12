// The one API helper. Use it from server and client components.
// Server: calls Spring Boot directly with the token from the cookie.
// Browser: calls /api/proxy/*, which adds the token (the cookie is HTTP-only).
export async function api(path, { method = "GET", body, headers = {} } = {}) {
  const h = { "Content-Type": "application/json", ...headers };
  let url;

  if (typeof window === "undefined") {
    const { cookies } = await import("next/headers");
    const token = (await cookies()).get("mc_token")?.value;
    if (token) h.Authorization = `Bearer ${token}`;
    const apiBase = String(process.env.API_URL ?? "").replace(/\/+$/, "");
    if (!apiBase) throw new Error("API_URL is not configured on the Next.js server.");
    url = `${apiBase}/api${path}`;
  } else {
    url = `/api/proxy${path}`;
  }

  const res = await fetch(url, {
    method,
    headers: h,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.message ?? "Something went wrong. Try again.");
    err.status = res.status;
    err.fieldErrors = data?.errors ?? data?.fieldErrors; // consistent Spring validation response
    throw err;
  }
  return data;
}
