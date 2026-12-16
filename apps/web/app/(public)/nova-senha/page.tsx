import { redirect } from "next/navigation";

type NovaSenhaPageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function NovaSenhaRedirectPage({
  searchParams,
}: NovaSenhaPageProps) {
  const { token } = await searchParams;
  if (token) {
    redirect(`/reset-password?token=${encodeURIComponent(token)}`);
  }
  redirect("/reset-password");
}
