"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/manager/dashboard", label: "Dashboard" },
  { href: "/manager/specialisations", label: "Specialisations" },
  { href: "/manager/rooms", label: "Rooms" },
  { href: "/manager/doctors", label: "Doctors" },
  { href: "/manager/sessions", label: "Sessions" },
  { href: "/manager/reception", label: "Reception" },
  { href: "/manager/notices", label: "Notices" },
  { href: "/manager/feedback", label: "Feedback" },
];

export default function ManagerNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Manager" className="page" style={{ display: "flex", flexWrap: "wrap", gap: "1rem", paddingBottom: 0 }}>
      {LINKS.map((l) => {
        const active = pathname.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined} style={{ fontWeight: active ? 700 : 400 }}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}