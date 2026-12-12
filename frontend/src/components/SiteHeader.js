import Link from "next/link";
import { cookies } from "next/headers";
import { decodeJwt } from "@/lib/jwt";
import { ROLE_HOME } from "@/lib/roles";
import { getUnreadCount } from "@/lib/services/notifications";
import LogoutButton from "./LogoutButton";
import LiveNotifications from "./LiveNotifications";

// Shows different links for guests and logged-in users. Patients also see their unread notification count.
export default async function SiteHeader() {
  const claims = decodeJwt((await cookies()).get("mc_token")?.value);
  const unread = claims?.role === "CUSTOMER" ? await getUnreadCount().catch(() => 0) : 0;
  const showBook = !claims || claims.role === "CUSTOMER";

  return (
    <header className="site-header">
      <nav aria-label="Main">
        <Link href="/" className="brand">
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <rect width="28" height="28" rx="8" fill="currentColor" />
            <path d="M12 6h4v6h6v4h-6v6h-4v-6H6v-4h6z" fill="#fff" />
          </svg>
          MediChannel
        </Link>
        <Link href="/doctors">Find a doctor</Link>
        <Link href="/notices">Notices</Link>
        <div className="nav-end">
          {claims ? (
            <>
              {claims.role === "CUSTOMER" && <LiveNotifications />}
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
          {showBook && <Link className="button" href="/doctors">Book now</Link>}
        </div>
      </nav>
    </header>
  );
}
