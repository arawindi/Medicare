import StaffAccountForm from "@/components/StaffAccountForm";

export const metadata = { title: "Create staff account | MediChannel" };

export default function NewStaffAccountPage() {
  return (
    <main className="page">
      <h1>Create staff account</h1>
      <p>Only doctor and manager accounts are created here. Patients register themselves.</p>
      <StaffAccountForm />
    </main>
  );
}