import Link from "next/link";
import RegisterForm from "@/components/RegisterForm";

export const metadata = { title: "Register | MediChannel" };

export default function RegisterPage() {
  return (
    <main className="page narrow">
      <h1>Create an account</h1>
      <RegisterForm />
      <p>
        Already registered? <Link href="/login">Log in</Link>
      </p>
    </main>
  );
}
