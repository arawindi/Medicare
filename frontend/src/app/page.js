import Link from "next/link";

export default function Home() {
  return (
    <main className="page">
      <h1>MediChannel</h1>
      <p>Book a doctor at Lanka Care Hospital and follow your queue live.</p>
      <Link href="/login">Log in</Link>
    </main>
  );
}
