import Link from "next/link";
import { cookies } from "next/headers";
import { decodeJwt } from "@/lib/jwt";
import { ROLE_HOME } from "@/lib/roles";
import { getUnreadCount } from "@/lib/services/notifications";
import LogoutButton from "./LogoutButton";

// Shows different links for guests and logged-in users. Patients also see their unread notification count.
export default async function SiteHeader() {
  const claims = decodeJwt((await cookies()).get("mc_token")?.value);
  const unread = claims?.role === "CUSTOMER" ? await getUnreadCount().catch(() => 0) : 0;

  return (
    <header className="site-header">
      <nav aria-label="Main">
        <Link href="/" className="brand">MediChannel</Link>
        <Link href="/doctors">Find a doctor</Link>
        <Link href="/notices">Notices</Link>
        <div className="nav-end">
          {claims ? (
            <>
              {claims.role === "CUSTOMER" && (
                <Link href="/patient/notifications">
                  Notifications
                  {unread > 0 && <span className="count" aria-label={`${unread} unread`}>{unread}</span>}
                </Link>
              )}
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
