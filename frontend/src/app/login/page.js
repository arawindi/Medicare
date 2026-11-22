import { Suspense } from "react";
import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="page narrow">
      <h1>Log in</h1>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
