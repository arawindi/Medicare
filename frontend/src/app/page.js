import Link from "next/link";

export default function Home() {
  return (
    <main className="page">
      <h1>MediChannel</h1>
      <p>Book a doctor at Lanka Care Hospital and follow your queue live.</p>
      <p>
        <Link className="button" href="/doctors">Find a doctor</Link>
      </p>
      <p>
        <Link href="/login">Log in</Link> or <Link href="/register">create an account</Link>
      </p>
    </main>
  );
}
