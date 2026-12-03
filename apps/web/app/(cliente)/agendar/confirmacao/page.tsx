import Link from "next/link"
import { CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

// Exibida após o agendamento ser confirmado com sucesso
// TODO: receber dados do agendamento via searchParams ou store

export default function ConfirmacaoPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-12">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
          <CheckCircle className="size-8 text-green-600 dark:text-green-400" strokeWidth={1.5} />
        </div>
        <h1 className="text-xl font-semibold">Agendamento confirmado!</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Seu agendamento foi realizado com sucesso. Você receberá uma confirmação em breve.
        </p>
      </div>

      {/* TODO: ResumoAgendamento com os dados reais */}
      <div className="w-full max-w-xs rounded-xl border border-border p-4 space-y-2">
        <p className="text-xs text-muted-foreground text-center">
          Resumo do agendamento aparecerá aqui
        </p>
      </div>

      <div className="flex w-full max-w-xs flex-col gap-3">
        <Button asChild className="w-full">
          <Link href="/perfil">Ver meus agendamentos</Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link href="/inicio">Voltar ao início</Link>
        </Button>
      </div>
    </div>
  )
}