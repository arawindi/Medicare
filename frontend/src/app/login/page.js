import { Suspense } from "react";
import Link from "next/link";
import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="page narrow">
      <h1>Log in</h1>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p>
        New patient? <Link href="/register">Create an account</Link>
      </p>
    </main>
  );
}
