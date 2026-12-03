"use client"

import { Button } from "@/components/ui/button"

// TODO: receber agendamentoId via searchParams
// TODO: StarRating component
// TODO: submeter avaliação via useMutation

export default function AvaliacaoPage() {
  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Avaliar serviço</h1>
        <p className="text-sm text-muted-foreground">
          Como foi sua experiência?
        </p>
      </div>

      <section className="flex flex-col gap-4">
        {/* TODO: <StarRating /> */}
        <div className="flex justify-center gap-2 py-4">
          <p className="text-sm text-muted-foreground">
            Componente de avaliação em breve
          </p>
        </div>

        {/* TODO: campo de comentário opcional */}

        <Button className="w-full">Enviar avaliação</Button>
      </section>
    </div>
  )
}