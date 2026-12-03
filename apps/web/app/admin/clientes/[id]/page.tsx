import ClienteDetalhesClient from "./ClienteDetalhesClient";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;

  return <ClienteDetalhesClient id={resolvedParams.id} />;
}
