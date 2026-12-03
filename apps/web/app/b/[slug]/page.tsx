import { redirect } from "next/navigation";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function BusinessSlugRootPage({ params }: Props) {
  const { slug } = await params;
  redirect(`/b/${slug}/agendar`);
}
