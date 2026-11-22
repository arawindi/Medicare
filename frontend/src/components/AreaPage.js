import LogoutButton from "./LogoutButton";

// Placeholder used by every role dashboard until the real pages are built.
export default function AreaPage({ title, role }) {
  return (
    <main className="page">
      <h1>{title}</h1>
      <p>Signed in as {role}. Pages for this area will be added here.</p>
      <LogoutButton />
    </main>
  );
}
