// Reads the JWT payload only to decide which pages to show.
// The signature is verified by Spring Boot on every API call.
export function decodeJwt(token) {
  if (!token) return null;
  try {
    const part = token.split(".")[1];
    const claims = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    if (claims.exp && claims.exp * 1000 < Date.now()) return null;
    return claims; // expected: { sub, role, exp }
  } catch {
    return null;
  }
}
