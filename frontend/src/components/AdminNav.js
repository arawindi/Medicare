"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/audit", label: "Audit log" },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="page" style={{ display: "flex", flexWrap: "wrap", gap: "1rem", paddingBottom: 0 }}>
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