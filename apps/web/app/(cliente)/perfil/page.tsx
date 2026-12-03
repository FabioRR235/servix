"use client"

import { useMemo, useState } from "react"
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit,
  KeyRound,
  Mail,
  Phone,
  Save,
  Star,
  User,
  X,
  XCircle,
} from "lucide-react"

import { Avatar } from "@/components/shared/avatar"
import { ServiceReviewModal } from "@/components/shared/ServiceReviewModal"
import { servicosMock } from "@/mocks/servicos/servicos"
import { useAuthStore } from "@/store/auth.store"

const servicos = Object.values(servicosMock)

const perfilClienteMock = {
  nota: 4.8,
  atendimentosRealizados: 32,
  classificacao: "Excelente cliente",
}

const agendamentosMock = [
  {
    id: "1",
    servicoId: servicos[0]?.id,
    profissional: "Fernanda",
    data: "28/05/2026",
    horario: "14:00",
    status: "PENDENTE",
  },
  {
    id: "2",
    servicoId: servicos[1]?.id,
    profissional: "Juliana",
    data: "20/05/2026",
    horario: "10:00",
    status: "CONCLUIDO",
  },
  {
    id: "3",
    servicoId: servicos[2]?.id,
    profissional: "Amanda",
    data: "14/05/2026",
    horario: "16:00",
    status: "CANCELADO",
  },
]

export default function PerfilPage() {
  const clienteLogado = useAuthStore((s) => s.cliente)

  const clienteInicial = {
    nome: clienteLogado?.nome ?? "Maria Eduarda",
    telefone: clienteLogado?.telefone ?? "(12) 99999-9999",
    email:
      (clienteLogado as { email?: string } | null)?.email ??
      "cliente@email.com",
  }

  const [cliente, setCliente] = useState(clienteInicial)
  const [filtro, setFiltro] = useState("TODOS")
  const [reviewTarget, setReviewTarget] = useState<{
    id: string
    serviceSummary: string
    professionalName: string
  } | null>(null)
  const [modalDadosAberto, setModalDadosAberto] = useState(false)
  const [modalAcessoAberto, setModalAcessoAberto] = useState(false)

  const [formDados, setFormDados] = useState(cliente)
  const [formAcesso, setFormAcesso] = useState({
    email: cliente.email,
    senhaAtual: "",
    novaSenha: "",
  })

  const agendamentosFiltrados = useMemo(() => {
    if (filtro === "TODOS") return agendamentosMock

    return agendamentosMock.filter(
      (agendamento) => agendamento.status === filtro,
    )
  }, [filtro])

  const possuiPendente = agendamentosMock.some(
    (item) => item.status === "PENDENTE",
  )

  function buscarNomeServico(servicoId?: string) {
    return (
      servicos.find((servico) => servico.id === servicoId)?.name ??
      "Serviço removido"
    );
  }

  function salvarDadosPessoais() {
    setCliente(formDados)
    setModalDadosAberto(false)
  }

  function salvarAcesso() {
    setCliente((clienteAtual) => ({
      ...clienteAtual,
      email: formAcesso.email,
    }))

    setFormAcesso({
      email: formAcesso.email,
      senhaAtual: "",
      novaSenha: "",
    })

    setModalAcessoAberto(false)
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 pb-40">
      <div className="rounded-3xl border bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Avatar nome={cliente.nome} size="lg" />

            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                {cliente.nome}
              </h1>

              <p className="text-sm text-gray-500">
                Área do cliente Beluxis Beauty
              </p>
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
            {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

          {possuiPendente && (
            <div className="flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-medium text-amber-700">
              <Clock3 size={16} />
              Você possui um agendamento pendente
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
          )}
          {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
        {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-3xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            Informações pessoais
          </h2>

          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border p-4">
              <User className="text-primary" size={18} />
              <div>
                <p className="text-xs text-gray-500">Nome</p>
                <p className="font-medium text-gray-900">{cliente.nome}</p>
                {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

            <div className="flex items-center gap-3 rounded-2xl border p-4">
              <Phone className="text-primary" size={18} />
              <div>
                <p className="text-xs text-gray-500">Telefone</p>
                <p className="font-medium text-gray-900">{cliente.telefone}</p>
                {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

            <div className="flex items-center gap-3 rounded-2xl border p-4">
              <Mail className="text-primary" size={18} />
              <div>
                <p className="text-xs text-gray-500">E-mail</p>
                <p className="font-medium text-gray-900">{cliente.email}</p>
                {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

            <div className="flex items-center gap-3 rounded-2xl border p-4">
              <Star className="text-amber-500" size={18} />
              <div>
                <p className="text-xs text-gray-500">
                  Avaliação dada pelo salão
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    {perfilClienteMock.classificacao}
                  </span>

                  <span className="text-sm font-semibold text-gray-900">
                    Nota {perfilClienteMock.nota.toFixed(1)}
                  </span>

                  <span className="text-sm text-gray-500">
                    ({perfilClienteMock.atendimentosRealizados} atendimentos)
                  </span>
                  {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
                {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
            {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                setFormDados(cliente)
                setModalDadosAberto(true)
              }}
              className="flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              <Edit size={16} />
              Alterar dados pessoais
            </button>

            <button
              type="button"
              onClick={() => {
                setFormAcesso({
                  email: cliente.email,
                  senhaAtual: "",
                  novaSenha: "",
                })
                setModalAcessoAberto(true)
              }}
              className="flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              <KeyRound size={16} />
              Alterar e-mail e senha
            </button>
            {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
        </section>

        <section className="rounded-3xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            Histórico de agendamentos
          </h2>

          <p className="text-sm text-gray-500">
            Visualize seus atendimentos anteriores e futuros.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {["TODOS", "PENDENTE", "CONCLUIDO", "CANCELADO"].map((status) => {
              const ativo = filtro === status

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFiltro(status)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    ativo
                      ? "bg-primary text-primary-foreground"
                      : "border bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {status === "TODOS"
                    ? "Todos"
                    : status === "PENDENTE"
                      ? "Pendentes"
                      : status === "CONCLUIDO"
                        ? "Concluídos"
                        : "Cancelados"}
                </button>
              )
            })}
            {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

          <div className="mt-6 space-y-4">
            {agendamentosFiltrados.map((agendamento) => (
              <div
                key={agendamento.id}
                className="rounded-3xl border p-5 transition hover:shadow-sm"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CalendarDays className="text-primary" size={18} />

                      <h3 className="font-semibold text-gray-900">
                        {buscarNomeServico(agendamento.servicoId)}
                      </h3>
                      {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

                    <p className="mt-2 text-sm text-gray-500">
                      {agendamento.data} às {agendamento.horario}
                    </p>

                    <p className="text-sm text-gray-500">
                      Profissional: {agendamento.profissional}
                    </p>
                    {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

                  {agendamento.status === "PENDENTE" && (
                    <span className="flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-medium text-amber-700">
                      <Clock3 size={16} />
                      Pendente
                    </span>
                  )}

                  {agendamento.status === "CONCLUIDO" && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 text-sm font-medium text-green-700">
                        <CheckCircle2 size={16} />
                        Concluído
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({
                            id: String(agendamento.id),
                            serviceSummary: buscarNomeServico(agendamento.servicoId),
                            professionalName: agendamento.profissional,
                          })
                        }
                        className="flex items-center gap-1.5 rounded-full border border-primary px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
                      >
                        <Star size={15} />
                        Avaliar serviço
                      </button>
                    </div>
                  )}

                  {agendamento.status === "CANCELADO" && (
                    <span className="flex items-center gap-2 rounded-full bg-red-100 px-4 py-2 text-sm font-medium text-red-700">
                      <XCircle size={16} />
                      Cancelado
                    </span>
                  )}
                  {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
                {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
            ))}
            {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
        </section>
        {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

      {modalDadosAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Alterar dados pessoais
              </h2>

              <button onClick={() => setModalDadosAberto(false)}>
                <X size={18} />
              </button>
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

            <div className="mt-5 space-y-4">
              <input
                value={formDados.nome}
                onChange={(e) =>
                  setFormDados({ ...formDados, nome: e.target.value })
                }
                className="w-full rounded-2xl border px-4 py-3 text-sm"
                placeholder="Nome"
              />

              <input
                value={formDados.telefone}
                onChange={(e) =>
                  setFormDados({ ...formDados, telefone: e.target.value })
                }
                className="w-full rounded-2xl border px-4 py-3 text-sm"
                placeholder="Telefone"
              />
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

            <button
              onClick={salvarDadosPessoais}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
            >
              <Save size={16} />
              Salvar alterações
            </button>
            {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
          {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
      )}

      {modalAcessoAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Alterar e-mail e senha
              </h2>

              <button onClick={() => setModalAcessoAberto(false)}>
                <X size={18} />
              </button>
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

            <div className="mt-5 space-y-4">
              <input
                value={formAcesso.email}
                onChange={(e) =>
                  setFormAcesso({ ...formAcesso, email: e.target.value })
                }
                className="w-full rounded-2xl border px-4 py-3 text-sm"
                placeholder="Novo e-mail"
              />

              <input
                type="password"
                value={formAcesso.senhaAtual}
                onChange={(e) =>
                  setFormAcesso({
                    ...formAcesso,
                    senhaAtual: e.target.value,
                  })
                }
                className="w-full rounded-2xl border px-4 py-3 text-sm"
                placeholder="Senha atual"
              />

              <input
                type="password"
                value={formAcesso.novaSenha}
                onChange={(e) =>
                  setFormAcesso({
                    ...formAcesso,
                    novaSenha: e.target.value,
                  })
                }
                className="w-full rounded-2xl border px-4 py-3 text-sm"
                placeholder="Nova senha"
              />
              {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>

            <button
              onClick={salvarAcesso}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
            >
              <Save size={16} />
              Salvar acesso
            </button>
            {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
          {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
      )}
      {reviewTarget && (
        <ServiceReviewModal
          open={Boolean(reviewTarget)}
          onOpenChange={(open) => {
            if (!open) setReviewTarget(null)
          }}
          appointmentId={reviewTarget.id}
          reviewToken="cliente-perfil"
          serviceSummary={reviewTarget.serviceSummary}
          professionalName={reviewTarget.professionalName}
        />
      )}
    </div>
  )
}