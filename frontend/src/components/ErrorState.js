"use client";

export default function ErrorState({ reset }) {
  return (
    <main className="page">
      <h1>Something went wrong</h1>
      <p>We could not load this page. Check your connection and try again.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
