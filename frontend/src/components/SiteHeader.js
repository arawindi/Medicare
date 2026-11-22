import Link from "next/link";
import { cookies } from "next/headers";
import { decodeJwt } from "@/lib/jwt";
import { ROLE_HOME } from "@/lib/roles";
import LogoutButton from "./LogoutButton";

// Shows different links for guests and logged-in users.
export default async function SiteHeader() {
  const claims = decodeJwt((await cookies()).get("mc_token")?.value);

  return (
    <header className="site-header">
      <nav aria-label="Main">
        <Link href="/" className="brand">MediChannel</Link>
        <Link href="/doctors">Find a doctor</Link>
        <div className="nav-end">
          {claims ? (
            <>
              <Link href={ROLE_HOME[claims.role] ?? "/"}>My dashboard</Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/register">Register</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
