import { PasswordForm } from "@/components/admin/password-form";
import { PageHeader } from "@/components/admin/ui";
import { ADMIN_EMAIL, requireAdmin, usesBuiltInPassword } from "@/lib/cms/auth";

export default async function AccountPage() {
  await requireAdmin();
  const builtIn = await usesBuiltInPassword();

  return (
    <>
      <PageHeader
        title="Account"
        description={
          <>
            Signed in as <strong>{ADMIN_EMAIL}</strong>.{" "}
            {builtIn
              ? "You are still using the built-in password; change it so only you know it."
              : "Your own password is in use."}
          </>
        }
      />
      <PasswordForm />
    </>
  );
}
