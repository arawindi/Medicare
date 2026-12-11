import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ChangePasswordForm from "@/components/ChangePasswordForm";

export const metadata = { title: "Change password | MediChannel" };

export default async function ChangePasswordPage({ searchParams }) {
  const store = await cookies();
  if (!store.get("mc_token")?.value) redirect("/login");
  const params = await searchParams;
  const candidate = typeof params?.next === "string" ? params.next : "/";
  const redirectTo = candidate.startsWith("/") && !candidate.startsWith("//") ? candidate : "/";
  return (
    <main className="page narrow">
      <h1>Change your password</h1>
      <p>Your account requires a new password before you continue.</p>
      <ChangePasswordForm redirectTo={redirectTo} />
    </main>
  );
}
