import { getProfile } from "@/lib/services/profile";
import ProfileForm from "@/components/ProfileForm";
import ChangePasswordForm from "@/components/ChangePasswordForm";

export const metadata = { title: "My profile | MediChannel" };

export default async function ProfilePage() {
  const profile = await getProfile();

  return (
    <main className="page medium">
      <h1>My profile</h1>
      <ProfileForm profile={profile} />

      <section>
        <h2>Change password</h2>
        <ChangePasswordForm />
      </section>
    </main>
  );
}
