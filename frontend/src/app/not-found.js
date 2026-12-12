import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <h1>Page not found</h1>
      <p>We could not find what you were looking for.</p>
      <Link href="/doctors">Find a doctor</Link>
    </main>
  );
}
