import { redirect } from "next/navigation";
import { auth } from "@/auth";

type Props = {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
};

export default async function BusinessAgendarLayout({ children, params }: Props) {
  const { slug } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect(`/b/${slug}/login?callbackUrl=${encodeURIComponent(`/b/${slug}/agendar`)}`);
  }

  return <>{children}</>;
}
