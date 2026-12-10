import { Endereco, Turma } from "@/types/models";
import { EventoCalendario, FormPacoteProps } from "@/types";
import { useEffect, useRef, useState } from "react";
import { ModalDeAula } from "@/components/modal-de-aula";
import Calendario from "@/components/calendario/calendario";
import { DirecaoCarregamento } from "@/types";
import { format } from "date-fns";
import { SlotInfo } from "react-big-calendar";

type ViewCalendario = "month" | "week" | "day";

export function FormPacoteContent({ aula, setAula, related, aulaPadrao, pacoteSelecionado, eventos, setEventos, aoSelecionarPacoteDoEvento, aoAtualizarPacote, aoAtualizarData, }: FormPacoteProps) {
    const [viewAtual, setViewAtual] = useState<ViewCalendario>("month");
    const [direcaoCarregando, setDirecaoCarregando] = useState<DirecaoCarregamento>(null);

    const criarDataDoMes = (mes?: string) => {
        const valor = mes ?? format(new Date(), "yyyy-MM");
        const [ano, numeroMes] = valor.split("-").map(Number);

        return new Date(ano, numeroMes - 1, 1, 12);
    };

    const [dataCalendario, setDataCalendario] = useState<Date>(criarDataDoMes);

    const [modalAberta, setModalAberta] = useState(false);

    const aulaBloqueada = aula != null && (
        aula.pacote_id != null
            ? Number(aula.pacote_id) !== Number(pacoteSelecionado?.id)
            : aula.pacote_temporario_id !== pacoteSelecionado?.id_temporario
    );

    useEffect(() => {
        aoAtualizarData(dataCalendario)
    }, [dataCalendario]);

    const normalizarEventos = (lista: EventoCalendario[]): EventoCalendario[] => {
        const unicos = new Map<string, EventoCalendario>();

        lista.forEach((evento, index) => {
            const chave = evento.id != null
                ? `id-${evento.id}`
                : `temp-${evento.id_temporario ?? index}`;

            unicos.set(chave, evento);
        });

        return Array.from(unicos.values()).map(evento => {
            const inicio = evento.start
                ? new Date(evento.start)
                : new Date(`${evento.dia}T${evento.horario}`);

            const fim = evento.end
                ? new Date(evento.end)
                : new Date(inicio.getTime() + 60 * 60 * 1000);

            return {
                ...evento,
                start: inicio,
                end: fim,
                title: evento.title
                    ?? evento.alunos?.map(aluno => aluno.nome).join(" - ")
                    ?? "",
            };
        });
    };

    const requisicaoMesRef = useRef(false);
    const aulasRemovidasRef = useRef<Set<string>>(new Set());
    const mesesCarregadosRef = useRef<Set<string>>(
        new Set([format(criarDataDoMes(), "yyyy-MM")])
    );

    const obterChaveEvento = (evento: EventoCalendario) => {
        if (evento.id != null) return `id-${evento.id}`;
        if (evento.id_temporario != null) return `temp-${evento.id_temporario}`;

        return null;
    };

    /*
     * Navegação e carregamento dos meses.
     */
    const navegarCalendario = async (novaData: Date) => {
        const novoMes = format(novaData, "yyyy-MM");
        const mesAtual = format(dataCalendario, "yyyy-MM");

        if (novoMes === mesAtual) {
            setDataCalendario(novaData);
            return;
        }

        if (mesesCarregadosRef.current.has(novoMes)) {
            setDataCalendario(novaData);
            return;
        }

        if (requisicaoMesRef.current) return;

        const dataAnterior = dataCalendario;

        const direcao: DirecaoCarregamento =
            novaData.getTime() < dataCalendario.getTime()
                ? "PREV"
                : "NEXT";

        requisicaoMesRef.current = true;

        setDirecaoCarregando(direcao);
        setDataCalendario(novaData);

        try {
            const response = await fetch(
                route("pacotes.aulas-mes", {
                    mes: novoMes,
                }),
                {
                    method: "GET",
                    headers: {
                        Accept: "application/json",
                        "X-Requested-With": "XMLHttpRequest",
                    },
                    credentials: "same-origin",
                }
            );

            if (!response.ok) throw new Error(`Erro ao carregar aulas: ${response.status}`);

            const resultado = await response.json();

            mesesCarregadosRef.current.add(novoMes);

            const eventosDoMes = normalizarEventos(
                resultado.aulas ?? []
            );

            setEventos(prev => {
                const idsExistentes = new Set(
                    prev
                        .map(obterChaveEvento)
                        .filter((chave): chave is string => chave !== null)
                );

                const novosEventos = eventosDoMes.filter(evento => {
                    const chave = obterChaveEvento(evento);

                    return (
                        chave !== null &&
                        !idsExistentes.has(chave) &&
                        !aulasRemovidasRef.current.has(chave)
                    );
                });

                return [...prev, ...novosEventos];
            });
        } catch (error) {
            console.error("Erro ao carregar calendário:", error);
            setDataCalendario(dataAnterior);
        } finally {
            requisicaoMesRef.current = false;
            setDirecaoCarregando(null);
        }
    };

    /*
     * Adiciona um evento ao calendário.
     */
    const adicionarEvento = (slot: SlotInfo) => {
        if (!pacoteSelecionado) return;
        if (!aulaPadrao) return;
        
        const inicio = new Date(slot.start);
        const horarioPadrao = aulaPadrao?.horario || format(inicio, "HH:mm");
        const [horas, minutos] = horarioPadrao.split(":").map(Number);

        inicio.setHours(horas, minutos, 0, 0);

        const fim = new Date(inicio);
        fim.setHours(fim.getHours() + 1);

        const dadosPadrao = Object.fromEntries(
            Object.entries(aulaPadrao).filter(
                ([chave]) => ![
                    "id",
                    "id_temporario",
                    "start",
                    "end",
                    "dia",
                    "horario",
                    "dia_da_semana",
                    "title",
                    "removivel",
                ].includes(chave)
            )
        );

        const alunosNovos = [...(aulaPadrao?.alunos ?? [])];

        const turmaId = aulaPadrao?.turma_id
            ?? aulaPadrao?.turma?.id
            ?? null;

        const enderecoId = aulaPadrao?.endereco_id
            ?? aulaPadrao?.endereco?.id
            ?? null;

        const turma = aulaPadrao?.turma
            ?? related?.turmas?.find((t: Turma) => Number(t.id) === Number(turmaId)) 
            ?? null;

        const endereco = aulaPadrao?.endereco
            ?? related?.enderecos?.find((e: Endereco) => Number(e.id) === Number(enderecoId))
            ?? null;

        const title = alunosNovos
            .filter(aluno => aluno?.nome)
            .map(aluno => aluno.nome)
            .join(" - ");

        const pacoteId = pacoteSelecionado.id ?? null;

        const aulaAtualizada = {
            ...dadosPadrao,
            id_temporario: Date.now(),

            // Referência ao pacote em manipulação
            pacote_id: pacoteId,
            pacote_temporario_id: pacoteId === null
                ? pacoteSelecionado.id_temporario
                : undefined,

            alunos: alunosNovos,
            turma_id: turmaId,
            turma,
            endereco_id: enderecoId,
            endereco,
            title,
            dia_da_semana: inicio.toLocaleDateString("pt-BR", {
                weekday: "long",
            }),
            dia: format(inicio, "yyyy-MM-dd"),
            horario: horarioPadrao,
            start: inicio,
            end: fim,
        } as EventoCalendario;

        // Inclui no calendário geral
        setEventos(prev => [...prev, aulaAtualizada]);

        // Inclui também nas aulas do pacote selecionado
        aoAtualizarPacote({
            ...pacoteSelecionado,
            aulas: [
                ...(pacoteSelecionado.aulas ?? []),
                aulaAtualizada,
            ],
        });

        setAula(aulaAtualizada);
    };

    /*
     * Verifica se o evento pode ser alterado.
     */
    const eventoBloqueado = (evento: EventoCalendario) => {
        if (!pacoteSelecionado) return true;
        if (evento.pacote_id != null) return Number(evento.pacote_id) !== Number(pacoteSelecionado.id);

        return evento.pacote_temporario_id !== pacoteSelecionado.id_temporario;
    };

    /*
     * Move um evento no calendário.
     */
    const moverEvento = (evento: EventoCalendario) => {
        const inicio = new Date(evento.start);

        if (Number.isNaN(inicio.getTime())) return;

        const fim = new Date(inicio);
        fim.setHours(fim.getHours() + 1);

        const aulaMovida = {
            ...evento,
            dia: format(inicio, "yyyy-MM-dd"),
            horario: format(inicio, "HH:mm"),
            dia_da_semana: inicio.toLocaleDateString("pt-BR", { weekday: "long" }),
            start: inicio,
            end: fim
        };

        setAula(aulaMovida);
    };

    /*
     * Atualiza o evento selecionado no calendário
     * quando os dados da aula são alterados no modal.
     */
    useEffect(() => {
        if (!aula || !pacoteSelecionado) return;

        const mesmaAula = (item: EventoCalendario, referencia: EventoCalendario) => {
            if (referencia.id_temporario != null) return String(item.id_temporario) === String(referencia.id_temporario);

            return referencia.id != null && Number(item.id) === Number(referencia.id);
        };

        if (aula.removivel) {
            const chaveRemovida = aula.id != null
                ? `id-${aula.id}`
                : aula.id_temporario != null
                    ? `temp-${aula.id_temporario}`
                    : null;

            if (chaveRemovida) aulasRemovidasRef.current.add(chaveRemovida);

            setEventos(prev =>
                prev.filter(evento => !mesmaAula(evento, aula))
            );

            aoAtualizarPacote({
                ...pacoteSelecionado,
                aulas: (pacoteSelecionado.aulas ?? []).filter(
                    aulaPacote => !mesmaAula(aulaPacote, aula)
                ),
            });

            setAula(null);
            setModalAberta(false);

            return;
        }

        setEventos(prev =>
            prev.map(evento => {
                if (!mesmaAula(evento, aula)) return evento;

                const inicio = new Date(`${aula.dia}T${aula.horario}`);
                const fim = new Date(inicio);
                fim.setHours(fim.getHours() + 1);

                return {
                    ...evento,
                    ...aula,
                    turma_id: aula.turma_id
                        ?? aula.turma?.id
                        ?? null,
                    endereco_id: aula.endereco_id
                        ?? aula.endereco?.id
                        ?? null,
                    title: aula.alunos
                        ?.filter(aluno => aluno?.nome)
                        .map(aluno => aluno.nome)
                        .join(" - "),
                    start: inicio,
                    end: fim
                };
            })
        );
    }, [aula]);

    /*
     * Sincroniza os eventos com as aulas do pacote.
     */
    useEffect(() => {
        if (!pacoteSelecionado) return;

        const aulasAtuais = pacoteSelecionado.aulas ?? [];

        const eventosDoPacote = eventos.filter(evento => {
            if (pacoteSelecionado.id != null) return Number(evento.pacote_id) === Number(pacoteSelecionado.id);

            return evento.pacote_temporario_id === pacoteSelecionado.id_temporario;
        });

        const aulasSincronizadas = aulasAtuais.map(aulaPacote => {
            const eventoAtualizado = eventosDoPacote.find(evento => {
                if (aulaPacote.id_temporario != null) return String(evento.id_temporario) === String(aulaPacote.id_temporario);

                return aulaPacote.id != null && Number(evento.id) === Number(aulaPacote.id);
            });

            return eventoAtualizado
                ? { ...aulaPacote, ...eventoAtualizado }
                : aulaPacote;
        });

        const eventosNovos = eventosDoPacote.filter(evento =>
            evento.id_temporario != null &&
            !aulasSincronizadas.some(aulaPacote => String(aulaPacote.id_temporario) === String(evento.id_temporario))
        );

        const novasAulas = [
            ...aulasSincronizadas,
            ...eventosNovos,
        ];

        const aulasAlteradas = JSON.stringify(pacoteSelecionado.aulas ?? []) !== JSON.stringify(novasAulas);
        if (aulasAlteradas) {
            aoAtualizarPacote({
                ...pacoteSelecionado,
                aulas: novasAulas,
            });
        }
    }, [eventos, pacoteSelecionado, aoAtualizarPacote]);

    const alterarView = (novaView: string) => setViewAtual(novaView as ViewCalendario);

    const selecionarEvento = (evento: EventoCalendario) => {
        setAula(evento);
        setModalAberta(true);
    };

    return (
        <div className="mb-2">
            <ModalDeAula
                aula={aula}
                setAula={setAula}
                related={related}
                open={modalAberta}
                setOpen={setModalAberta}
                aulaBloqueada={aulaBloqueada}
                onEditarPacote={() => {
                    if (!aula) return;

                    const aulaSelecionada = aula;

                    aoSelecionarPacoteDoEvento(aulaSelecionada);
                    setModalAberta(true);
                }}
            />

            <div className="h-[700px] rounded-xl border p-3 dark:border-gray-700">
                <Calendario
                    data={dataCalendario}
                    eventos={eventos}
                    view={viewAtual}
                    direcaoCarregando={direcaoCarregando}
                    onNavigate={navegarCalendario}
                    onView={alterarView}
                    onSelectSlot={adicionarEvento}
                    onSelectEvent={selecionarEvento}
                    onDoubleClickEvento={selecionarEvento}
                    onEventDrop={moverEvento}
                    eventoBloqueado={eventoBloqueado}
                    pacoteSelecionadoId={pacoteSelecionado?.id ?? null}
                    pacoteSelecionadoTemporarioId={pacoteSelecionado?.id_temporario ?? null}
                />
            </div>
        </div>
    );
}
