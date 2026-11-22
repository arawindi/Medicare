import { Suspense } from "react";
import Link from "next/link";
import LoginForm from "@/components/LoginForm";

// Demo accounts only exist while building with mock data, never in production.
const SHOW_DEMO = process.env.USE_MOCK !== "false" && process.env.NODE_ENV !== "production";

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
      {SHOW_DEMO && (
        <p className="muted">
          Demo login (mock mode): patient@test.lk, doctor@test.lk, manager@test.lk or admin@test.lk, password Test@1234
        </p>
      )}
    </main>
  );
}
