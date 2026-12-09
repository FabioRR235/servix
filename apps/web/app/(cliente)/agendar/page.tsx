"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock,
  Plus,
} from "lucide-react";

import { servicosMock } from "@/mocks/servicos/servicos";
import { useAgendamentoStore } from "@/store/agendamento.store";

const servicos = Object.values(servicosMock).filter(
  (servico) => servico.isActive,
);

const horariosBase = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
];

const meses = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function formatarDataChave(data: Date) {
  return data.toISOString().split("T")[0];
}

function formatarDuracao(minutos: number) {
  if (minutos >= 60) {
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;

    return resto > 0 ? `${horas}h ${resto}m` : `${horas}h`;
  }

  return `${minutos}m`;
}

function gerarDiasCalendario(ano: number, mes: number) {
  const primeiroDia = new Date(ano, mes, 1);
  const ultimoDia = new Date(ano, mes + 1, 0);
  const totalDias = ultimoDia.getDate();
  const inicioSemana = primeiroDia.getDay();

  const diasAnteriores = Array.from({ length: inicioSemana }, (_, index) => {
    const data = new Date(ano, mes, index - inicioSemana + 1);
    return { data, foraDoMes: true };
  });

  const diasDoMes = Array.from({ length: totalDias }, (_, index) => {
    const data = new Date(ano, mes, index + 1);
    return { data, foraDoMes: false };
  });

  const totalCasas = diasAnteriores.length + diasDoMes.length;
  const diasDepois = Array.from({ length: 42 - totalCasas }, (_, index) => {
    const data = new Date(ano, mes + 1, index + 1);
    return { data, foraDoMes: true };
  });

  return [...diasAnteriores, ...diasDoMes, ...diasDepois];
}

export default function AgendamentoPage() {
  const hoje = new Date();

  const [mesAtual, setMesAtual] = useState(hoje.getMonth());
  const [anoAtual, setAnoAtual] = useState(hoje.getFullYear());
  const [carregandoHorarios, setCarregandoHorarios] = useState(false);
  const [confirmado, setConfirmado] = useState(false);
  const [mostrarServicos, setMostrarServicos] = useState(true);

  const {
    data,
    horario,
    servicos: servicosSelecionados,
    total,
    duracao,
    setData,
    setHorario,
    toggleServico,
    setResumo,
  } = useAgendamentoStore();

  const diasCalendario = useMemo(
    () => gerarDiasCalendario(anoAtual, mesAtual),
    [anoAtual, mesAtual],
  );

  const servicosEscolhidos = useMemo(() => {
    return servicos.filter((servico) =>
      servicosSelecionados.includes(servico.id),
    );
  }, [servicosSelecionados]);

  const servicosDisponiveis = useMemo(() => {
    return servicos.filter(
      (servico) => !servicosSelecionados.includes(servico.id),
    );
  }, [servicosSelecionados]);

  useEffect(() => {
    const novoTotal = servicosEscolhidos.reduce(
      (acc, servico) => acc + servico.price,
      0,
    );

    const novaDuracao = servicosEscolhidos.reduce(
      (acc, servico) => acc + servico.durationMinutes,
      0,
    );

    setResumo(novoTotal, novaDuracao);
  }, [servicosEscolhidos, setResumo]);

  const podeAgendar = Boolean(
    data && horario && servicosSelecionados.length > 0,
  );

  function selecionarData(dataSelecionada: Date, foraDoMes: boolean) {
    if (foraDoMes) return;

    const dataHoje = new Date();
    dataHoje.setHours(0, 0, 0, 0);

    const dataClicada = new Date(dataSelecionada);
    dataClicada.setHours(0, 0, 0, 0);

    if (dataClicada < dataHoje) return;

    setData(formatarDataChave(dataSelecionada));
    setCarregandoHorarios(true);
    setConfirmado(false);

    setTimeout(() => {
      setCarregandoHorarios(false);
    }, 500);
  }

  function voltarMes() {
    if (mesAtual === 0) {
      setMesAtual(11);
      setAnoAtual((ano) => ano - 1);
      return;
    }

    setMesAtual((mes) => mes - 1);
  }

  function avancarMes() {
    if (mesAtual === 11) {
      setMesAtual(0);
      setAnoAtual((ano) => ano + 1);
      return;
    }

    setMesAtual((mes) => mes + 1);
  }

  function selecionarServico(id: string) {
    toggleServico(id);
    setMostrarServicos(false);
    setConfirmado(false);
  }

  function removerServico(id: string) {
    toggleServico(id);
    setConfirmado(false);

    if (servicosSelecionados.length <= 1) {
      setMostrarServicos(true);
    }
  }

  function selecionarHorario(horarioSelecionado: string) {
    setHorario(horarioSelecionado);
    setConfirmado(false);
  }

  function agendar() {
    if (!podeAgendar) return;
    setConfirmado(true);
  }

  return (
    <main className="min-h-screen bg-background px-4 py-5 text-foreground">
      <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[420px_1fr]">
        <div className="mx-auto flex min-h-[calc(100vh-40px)] w-full max-w-sm flex-col rounded-[2rem] bg-card px-4 py-6 pb-28 shadow-sm lg:max-w-none">
          <header className="mb-4 flex items-center gap-4">
            <button type="button" className="text-foreground">
              <ArrowLeft size={20} />
            </button>

            <h1 className="text-sm font-bold">Agendamento</h1>
          </header>

          <section>
            <h2 className="mb-2 text-sm font-bold">Selecione a data</h2>

            <div className="rounded-2xl bg-accent/40 p-4">
              <div className="mb-4 flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground">
                <button type="button" onClick={voltarMes}>
                  <ChevronLeft size={24} />
                </button>

                <strong className="text-sm">
                  {meses[mesAtual]} - {anoAtual}
                </strong>

                <button type="button" onClick={avancarMes}>
                  <ChevronRight size={24} />
                </button>
              </div>

              <div className="mb-3 grid grid-cols-7 text-center text-xs text-muted-foreground">
                <span>Dom</span>
                <span>Seg</span>
                <span>Ter</span>
                <span>Qua</span>
                <span>Quin</span>
                <span>Sex</span>
                <span>Sab</span>
              </div>

              <div className="grid grid-cols-7 gap-y-4 text-center text-xs font-bold">
                {diasCalendario.map((item) => {
                  const chave = formatarDataChave(item.data);
                  const ativo = data === chave;

                  const dataHoje = new Date();
                  dataHoje.setHours(0, 0, 0, 0);

                  const dataItem = new Date(item.data);
                  dataItem.setHours(0, 0, 0, 0);

                  const passado = dataItem < dataHoje;

                  return (
                    <button
                      key={chave}
                      type="button"
                      disabled={item.foraDoMes || passado}
                      onClick={() => selecionarData(item.data, item.foraDoMes)}
                      className={`mx-auto flex size-8 items-center justify-center rounded-full transition ${
                        ativo
                          ? "bg-primary text-primary-foreground"
                          : item.foraDoMes || passado
                            ? "text-muted-foreground/40"
                            : "text-foreground"
                      }`}
                    >
                      {String(item.data.getDate()).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="mt-5 space-y-3">
            {servicosEscolhidos.length > 0 && (
              <div className="space-y-3">
                {servicosEscolhidos.slice(0, 1).map((servico) => (
                  <button
                    key={servico.id}
                    type="button"
                    onClick={() => removerServico(servico.id)}
                    className="flex w-full items-center justify-between rounded-md border border-border bg-muted px-3 py-3 text-xs font-semibold"
                  >
                    <span>{servico.name}</span>

                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1">
                        <Clock
                          size={14}
                          className="rounded-full bg-primary p-0.5 text-primary-foreground"
                        />
                        {formatarDuracao(servico.durationMinutes)}
                      </span>

                      <span className="flex items-center gap-1">
                        <CircleDollarSign
                          size={14}
                          className="text-green-700"
                        />
                        R$ {servico.price.toFixed(2)}
                      </span>
                    </div>
                  </button>
                ))}

                {servicosEscolhidos.length > 1 && (
                  <div className="rounded-md border border-border bg-muted px-3 py-2">
                    {servicosEscolhidos.slice(1).map((servico) => (
                      <button
                        key={servico.id}
                        type="button"
                        onClick={() => removerServico(servico.id)}
                        className="flex w-full items-center justify-between py-3 text-xs font-semibold"
                      >
                        <span>{servico.name}</span>

                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1">
                            <Clock
                              size={14}
                              className="rounded-full bg-primary p-0.5 text-primary-foreground"
                            />
                            {formatarDuracao(servico.durationMinutes)}
                          </span>

                          <span className="flex items-center gap-1">
                            <CircleDollarSign
                              size={14}
                              className="text-green-700"
                            />
                            R$ {servico.price.toFixed(2)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(mostrarServicos || servicosEscolhidos.length === 0) &&
              servicosDisponiveis.length > 0 && (
                <div className="rounded-md border border-border bg-muted px-3 py-3">
                  <div className="space-y-2">
                    <h3 className="px-1 pb-1 text-xs font-bold text-foreground">
                      Selecione o serviço
                    </h3>

                    {servicosDisponiveis.map((servico) => (
                      <button
                        key={servico.id}
                        type="button"
                        onClick={() => selecionarServico(servico.id)}
                        className="flex w-full items-center justify-between rounded-lg bg-card px-2 py-3 text-left text-xs font-semibold text-foreground transition hover:bg-background"
                      >
                        <span>{servico.name}</span>

                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1">
                            <Clock
                              size={14}
                              className="rounded-full bg-primary p-0.5 text-primary-foreground"
                            />
                            {formatarDuracao(servico.durationMinutes)}
                          </span>

                          <span className="flex items-center gap-1">
                            <CircleDollarSign
                              size={14}
                              className="text-green-700"
                            />
                            R$ {servico.price.toFixed(2)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {servicosEscolhidos.length > 0 &&
              servicosSelecionados.length < servicos.length && (
                <button
                  type="button"
                  onClick={() => setMostrarServicos((atual) => !atual)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-primary py-3 text-xs font-bold text-primary"
                >
                  {mostrarServicos ? "Fechar" : "Adicionar Serviço"}
                  <Plus size={16} />
                </button>
              )}
          </section>

          <section className="mt-10">
            <h2 className="mb-4 text-sm font-bold">Selecione a hora</h2>

            {!data && (
              <p className="text-center text-sm text-gray-500">
                Escolha uma data para carregar os horários.
              </p>
            )}

            {carregandoHorarios && (
              <p className="text-center text-sm text-gray-500">
                Buscando horários disponíveis...
              </p>
            )}

            {data && !carregandoHorarios && (
              <>
                <p className="mb-5 text-center text-3xl font-bold text-primary">
                  {horario || "Selecione"}
                </p>

                <div className="grid grid-cols-3 gap-3">
                  {horariosBase.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => selecionarHorario(item)}
                      className={`rounded-xl border px-3 py-4 text-lg font-bold transition ${
                        horario === item
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:border-primary"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          <div className="mt-auto pt-8 lg:hidden">
            <div className="mb-4 rounded-xl bg-muted px-4 py-3 text-xs">
              <div className="flex justify-between">
                <span>Total</span>
                <strong>R$ {total.toFixed(2).replace(".", ",")}</strong>
              </div>

              <div className="mt-1 flex justify-between">
                <span>Duração</span>
                <strong>{duracao} min</strong>
              </div>
            </div>

            {confirmado && (
              <p className="mb-3 rounded-xl bg-green-50 px-4 py-3 text-center text-xs font-semibold text-green-700">
                Agendamento realizado com sucesso!
              </p>
            )}

            <button
              type="button"
              disabled={!podeAgendar}
              onClick={agendar}
              className={`w-full rounded-lg py-4 text-sm font-bold transition ${
                podeAgendar
                  ? "bg-primary text-primary-foreground"
                  : "cursor-not-allowed bg-gray-300 text-gray-500"
              }`}
            >
              Agendar
            </button>
          </div>
        </div>

        <aside className="hidden h-fit rounded-[2rem] bg-card p-6 shadow-sm lg:block">
          <h2 className="mb-6 text-xl font-bold">Resumo do agendamento</h2>

          <div className="space-y-4 text-sm">
            <div className="flex justify-between border-b border-border pb-3">
              <span className="text-muted-foreground">Data</span>
              <strong>
                {data
                  ? new Date(`${data}T00:00:00`).toLocaleDateString("pt-BR")
                  : "-"}
              </strong>
            </div>

            <div className="flex justify-between border-b border-border pb-3">
              <span className="text-muted-foreground">Horário</span>
              <strong>{horario || "-"}</strong>
            </div>

            <div className="border-b border-border pb-3">
              <div className="mb-2 flex justify-between">
                <span className="text-muted-foreground">Serviços</span>
                <strong>{servicosEscolhidos.length}</strong>
              </div>

              {servicosEscolhidos.length > 0 && (
                <div className="space-y-2">
                  {servicosEscolhidos.map((servico) => (
                    <div
                      key={servico.id}
                      className="flex justify-between rounded-lg bg-muted px-3 py-2 text-xs font-semibold"
                    >
                      <span>{servico.name}</span>
                      <span>R$ {servico.price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between border-b border-border pb-3">
              <span className="text-muted-foreground">Duração</span>
              <strong>{duracao} min</strong>
            </div>

            <div className="flex justify-between text-lg">
              <span className="font-semibold">Total</span>
              <strong className="text-primary">
                R$ {total.toFixed(2).replace(".", ",")}
              </strong>
            </div>
          </div>

          {confirmado && (
            <p className="mt-5 rounded-xl bg-green-50 px-4 py-3 text-center text-sm font-semibold text-green-700">
              Agendamento realizado com sucesso!
            </p>
          )}

          <button
            type="button"
            disabled={!podeAgendar}
            onClick={agendar}
            className={`mt-6 w-full rounded-xl py-4 text-sm font-bold transition ${
              podeAgendar
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "cursor-not-allowed bg-gray-300 text-gray-500"
            }`}
          >
            Agendar
          </button>
        </aside>
      </div>
    </main>
  );
}