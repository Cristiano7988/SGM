import { useForm, usePage } from "@inertiajs/react";
import { Aula, Endereco, Pacote, Turma } from "@/types/models";
import { FormProps } from "@/types";
import { LoaderCircle } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { ModalDeAula } from "@/components/modal-de-aula";
import { Calendar, dateFnsLocalizer, Views } from "react-big-calendar";
import withDragAndDrop from "react-big-calendar/lib/addons/dragAndDrop";
import "react-big-calendar/lib/addons/dragAndDrop/styles.css";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import "react-big-calendar/lib/css/react-big-calendar.css";
import "./../../../css/calendar.css";

type DirecaoCarregamento = 'PREV' | 'NEXT' | null;

const CalendarioLoadingContext =
    React.createContext<DirecaoCarregamento>(null);

function ToolbarCalendario({
    label,
    onNavigate,
    onView,
    view,
    views,
}: any) {
    const direcaoCarregando = React.useContext(
        CalendarioLoadingContext
    );

    const viewsDisponiveis = Array.isArray(views)
        ? views
        : Object.keys(views ?? {});

    const nomesViews: Record<string, string> = {
        month: "Mês",
        week: "Semana",
        day: "Dia",
        agenda: "Agenda",
    };

    return (
        <div className="rbc-toolbar">
            <span className="rbc-btn-group">
                <button
                    type="button"
                    disabled={direcaoCarregando !== null}
                    onClick={() => onNavigate("PREV")}
                    children={direcaoCarregando === "PREV"
                        ? <LoaderCircle size={16} className="animate-spin" />
                        : "Anterior"
                    }
                />

                <button
                    type="button"
                    disabled={direcaoCarregando !== null}
                    onClick={() => onNavigate("TODAY")}
                    children="Hoje"
                />

                <button
                    type="button"
                    disabled={direcaoCarregando !== null}
                    onClick={() => onNavigate("NEXT")}
                    children={direcaoCarregando === "NEXT"
                        ? <LoaderCircle size={16} className="animate-spin" />
                        : "Próximo"
                    }
                />
            </span>

            <span className="rbc-toolbar-label">
                {label}
            </span>

            <span className="rbc-btn-group">
                {viewsDisponiveis.map((nome: string) => (
                    <button
                        key={nome}
                        type="button"
                        className={view === nome ? "rbc-active" : ""}
                        onClick={() => onView(nome)}
                    >
                        {nomesViews[nome] ?? nome}
                    </button>
                ))}
            </span>
        </div>
    );
}

const locales = {
    "pt-BR": ptBR,
};

const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 0 }),
    getDay,
    locales,
});

const DragAndDropCalendar = withDragAndDrop(Calendar);

interface EventoCalendario extends Aula {
    start: Date;
    end: Date;
    title: string;
}

interface EntradaEventoCalendario extends Partial<Aula> {
    start?: Date | string;
    end?: Date | string;
    title?: string;
}

interface FormPacoteProps {
    initialData: Pacote,
    endpoint: string,
    aula: Aula | null,
    related: any,
    setAula: (aula: Aula | null) => void,
    setPacote: React.Dispatch<React.SetStateAction<Pacote>>,
    aulaPadrao: Aula | null,
    setProcessing: (processing: boolean) => void,
}

export function FormPacoteContent({ initialData, endpoint, related, aula, setAula, setPacote, aulaPadrao, setProcessing }: FormPacoteProps) {
    const [viewAtual, setViewAtual] = useState<'month' | 'week' | 'day'>('month');

    const page = usePage<any>();

    const [direcaoCarregando, setDirecaoCarregando] = useState<DirecaoCarregamento>(null);

    const criarDataDoMes = (mes?: string) => {
        const valor = mes ?? format(new Date(), "yyyy-MM");
        const [ano, numeroMes] = valor.split("-").map(Number);

        return new Date(ano, numeroMes - 1, 1, 12);
    };

    const [dataCalendario, setDataCalendario] = useState<Date>(() => criarDataDoMes(page.props.mes));
    
    const { data, errors, processing, transform, post, put, setData } = useForm<FormProps<Pacote>>(initialData);
    const edit = location.pathname.includes("edit");
    const [modalAberta, setModalAberta] = useState(false);
    const aulaBloqueada = aula?.id != null &&
        (!edit || Number(aula.pacote_id) !== Number(data.id));



    const normalizarEventos = (lista: EntradaEventoCalendario[]): EventoCalendario[] => {
        const unicos = new Map<string, EntradaEventoCalendario>();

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
                title: evento.title ??
                    evento.alunos?.map(aluno => aluno.nome).join(" - ") ??
                    "",
            } as EventoCalendario;
        });
    };

    const aulasMes = page.props.aulas ?? related?.aulas ?? [];

    const [eventos, setEventos] = useState<EventoCalendario[]>(() =>
        normalizarEventos([
            ...aulasMes,
            ...(initialData?.aulas ?? []),
        ])
    );

    const requisicaoMesRef = useRef(false);
    const aulasRemovidasRef = useRef<Set<string>>(new Set());
    const mesesCarregadosRef = useRef<Set<string>>(
        new Set([format(criarDataDoMes(page.props.mes), "yyyy-MM")])
    );

    const obterChaveEvento = (evento: Partial<Aula>) => {
        if (evento.id != null) return `id-${evento.id}`;

        if (evento.id_temporario != null) {
            return `temp-${evento.id_temporario}`;
        }

        return null;
    };

    const navegarCalendario = async (novaData: Date) => {
        const novoMes = format(novaData, "yyyy-MM");
        const mesAtual = format(dataCalendario, "yyyy-MM");

    // Se permanecer no mesmo mês, apenas movimenta a visualização.
    if (novoMes === mesAtual) {
        setDataCalendario(novaData);
        return;
    }

    // Se o mês já foi carregado, não consulta novamente o banco.
    if (mesesCarregadosRef.current.has(novoMes)) {
        setDataCalendario(novaData);
        return;
    }

    // Evita requisições simultâneas.
    if (requisicaoMesRef.current) return;

    const pacoteId = data.id ?? initialData.id;

    if (!edit || !pacoteId) {
        setDataCalendario(novaData);
        setDirecaoCarregando(null);
        return;
    }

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
                pacote: pacoteId,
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

            return [
                ...prev,
                ...novosEventos,
            ];
        });

    } catch (error) {
        console.error("Erro ao carregar calendário:", error);

        setDataCalendario(dataAnterior);
    } finally {
        requisicaoMesRef.current = false;
        setDirecaoCarregando(null);
    }
};

    useEffect(() => {
        setProcessing(processing);
    }, [processing, setProcessing]);

    /*
     * Adiciona um evento ao calendário.
     */

    const adicionarEvento = (e: any) => {
        const inicio = new Date(e.start);
        const horarioPadrao = aulaPadrao?.horario || format(inicio, "HH:mm");
        const [horas, minutos] = horarioPadrao.split(":").map(Number);

        // Mantém a data escolhida no calendário,
        // mas aplica o horário da aula padrão.
        inicio.setHours(horas, minutos, 0, 0);

        const fim = new Date(inicio);
        fim.setHours(fim.getHours() + 1);

        const dadosPadrao = Object.fromEntries(
            Object.entries(aulaPadrao ?? {}).filter(
                ([chave]) => ![
                    'id',
                    'id_temporario',
                    'start',
                    'end',
                    'dia',
                    'horario',
                    'dia_da_semana',
                    'title',
                    'removivel'
                ].includes(chave)
            )
        );

        const alunosNovos = [...(aulaPadrao?.alunos ?? [])];

        const turmaId = aulaPadrao?.turma_id ?? aulaPadrao?.turma?.id ?? null;
        const enderecoId = aulaPadrao?.endereco_id ?? aulaPadrao?.endereco?.id ?? null;

        const turma = aulaPadrao?.turma ??
            related.turmas.find((t: Turma) => Number(t.id) === Number(turmaId)) ?? null;

        const endereco = aulaPadrao?.endereco ??
            related.enderecos.find((e: Endereco) => Number(e.id) === Number(enderecoId)) ?? null;

        const title = alunosNovos
            .filter(aluno => aluno?.nome)
            .map(aluno => aluno.nome)
            .join(" - ");

        const aulaAtualizada = {
            ...dadosPadrao,
            id_temporario: Date.now(),
            alunos: alunosNovos,
            turma_id: turmaId,
            turma,
            endereco_id: enderecoId,
            endereco,
            title,
            dia_da_semana: inicio.toLocaleDateString("pt-BR", { weekday: "long" }),
            dia: format(inicio, "yyyy-MM-dd"),
            horario: horarioPadrao,
            start: inicio,
            end: fim,
        };

        setEventos(prev => [...prev, aulaAtualizada as unknown as EventoCalendario]);

        // O useEffect do componente pai atualizará aulaPadrao.
        setAula(aulaAtualizada as unknown as Aula);
    };

    const eventoBloqueado = (evento: Aula) => {
        const aulaSalva =
            evento?.id != null &&
            evento?.id_temporario == null;

        if (!aulaSalva) return false;

        if (!edit) return true;

        return Number(evento?.pacote_id) !== Number(data.id);
    };

    const moverEvento = ({ event, start }: { event: any; start: Date | string; }) => {
        const inicio = new Date(start);

        if (Number.isNaN(inicio.getTime())) return;

        const fim = new Date(inicio);
        fim.setHours(fim.getHours() + 1);

        const aulaMovida = {
            ...event,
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
     * quando os dados da aula são alterados no modal
     * ou nos selects superiores.
     */
    useEffect(() => {
        if (!aula) return;

        const mesmaAula = (item: Aula, referencia: Aula) => {
            if (referencia.id_temporario != null) {
                return String(item.id_temporario) ===
                    String(referencia.id_temporario);
            }

            return referencia.id != null &&
                Number(item.id) === Number(referencia.id);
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

            setData(prev => ({
                ...prev,
                aulas: (prev.aulas ?? []).filter(
                    aulaPacote => !mesmaAula(aulaPacote, aula)
                ),
            }));

            setPacote(prev => ({
                ...prev,
                aulas: (prev.aulas ?? []).filter(
                    aulaPacote => !mesmaAula(aulaPacote, aula)
                )
            }));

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
                    turma_id: aula.turma_id ?? aula.turma?.id ?? null,
                    endereco_id: aula.endereco_id ?? aula.endereco?.id ?? null,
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
     * Sincroniza todos os eventos do calendário
     * com as aulas pertencentes ao pacote.
     */
    useEffect(() => {
        const aulasAtuais = data.aulas ?? [];

        const aulasAtualizadas = aulasAtuais.map(aulaPacote => {
            const eventoAtualizado = eventos.find(evento => {
                if (aulaPacote.id_temporario != null) return evento.id_temporario === aulaPacote.id_temporario;

                return evento.id === aulaPacote.id;
            });

            if (!eventoAtualizado) return aulaPacote;

            return {
                ...aulaPacote,
                ...eventoAtualizado,

                turma_id:
                    eventoAtualizado.turma_id ??
                    eventoAtualizado.turma?.id ??
                    aulaPacote.turma_id ??
                    null,

                endereco_id:
                    eventoAtualizado.endereco_id ??
                    eventoAtualizado.endereco?.id ??
                    aulaPacote.endereco_id ??
                    aulaPacote.endereco?.id ??
                    null,

                turma:
                    eventoAtualizado.turma ??
                    aulaPacote.turma ??
                    undefined,

                endereco:
                    eventoAtualizado.endereco ??
                    aulaPacote.endereco ??
                    undefined,

                alunos:
                    eventoAtualizado.alunos ??
                    aulaPacote.alunos ??
                    [],
            };
        });

        const eventosNovos = eventos.filter(evento =>
            evento.id_temporario != null &&
            !aulasAtualizadas.some(
                aulaPacote =>
                    aulaPacote.id_temporario === evento.id_temporario
            )
        );

        const aulasSincronizadas = [
            ...aulasAtualizadas,
            ...eventosNovos,
        ];

        setData('aulas', aulasSincronizadas as any);

        setPacote(prev => ({
            ...prev,
            aulas: aulasSincronizadas,
        }));
    }, [eventos, setData, setPacote]);

    const EventoCalendario = ({ event }: any) => {
        const horario = event.start
            ? new Date(event.start).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
            })
            : '';

        const { logradouro, numero, complemento} = event.endereco ?? {};

        return (
            <div
                title={`${event.title || 'Aula'} - ${horario}\n${logradouro}, ${numero} - ${complemento}`}
                className="w-full h-full overflow-hidden"
                children={event.title}
            />
        );
    };

    /*
     * Envio do formulário.
     */
    const submit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        transform(formData => {
            const aulasFormatadas = (formData.aulas ?? []).map(aula => {
                const alunos = (aula.alunos ?? []).filter(aluno => aluno?.id != null && Number(aluno.id) > 0);
                const quantidadeAlunos = alunos.length;

                const obterTurma = (aula: Partial<Aula>): Turma | null => {
                    const turmaId = aula.turma_id ?? aula.turma?.id;

                    if (!turmaId) return null;

                    return related.turmas?.find(
                        (turma: Turma) => Number(turma.id) === Number(turmaId)
                    ) ?? aula.turma ?? null;
                };

                const turma = obterTurma(aula);
                const valorTurma = Number(turma?.valor ?? 0);
                const taxaDeslocamento = Number(aula.taxa_de_deslocamento ?? 0);
                const valorAula = valorTurma * quantidadeAlunos + taxaDeslocamento;

                return {
                    ...(aula.id ? { id: aula.id } : {}),
                    dia: aula.dia,
                    horario: aula.horario,
                    turma_id: aula.turma_id ?? aula.turma?.id ?? null,
                    endereco_id: aula.endereco_id ?? aula.endereco?.id,
                    valor: valorAula,
                    taxa_de_deslocamento: taxaDeslocamento,
                    tempo_de_deslocamento: Number(aula.tempo_de_deslocamento ?? 0),
                    distancia: Number(aula.distancia ?? 0),
                    alunos: alunos.map(aluno => ({ id: aluno.id }))
                };
            });

            const valorPacote = aulasFormatadas.reduce((total, aula) => total + aula.valor, 0);

            return {
                ...formData,
                valor: valorPacote,
                aulas: aulasFormatadas
            };
        });

        edit ? put(endpoint) : post(endpoint);
    };

    return (
        <form id="form-pacote" className="mb-2" onSubmit={submit}>
            <ModalDeAula
                aula={aula}
                setAula={setAula}
                errors={errors}
                related={related}
                open={modalAberta}
                setOpen={setModalAberta}
                aulaBloqueada={aulaBloqueada}
            />

            <div className="h-[700px] rounded-xl border p-3 dark:border-gray-700">
                <CalendarioLoadingContext.Provider value={direcaoCarregando}>
                    <DragAndDropCalendar
                        date={dataCalendario}
                        onNavigate={navegarCalendario}

                        onEventDrop={moverEvento}
                        resizable={false}
                        view={viewAtual}
                        onView={(novaView: string) =>
                            setViewAtual(novaView as 'month' | 'week' | 'day')
                        }
                        className={`calendario-${viewAtual}`}
                        localizer={localizer}
                        events={eventos}
                        startAccessor="start"
                        endAccessor="end"
                        titleAccessor="title"
                        
                        formats={{
                            agendaDateFormat: 'dd/MM',
                        }}

                        min={new Date(1970, 0, 1, 7, 0, 0)}
                        max={new Date(1970, 0, 1, 23, 0, 0)}

                        components={{
                            toolbar: ToolbarCalendario,
                            event: EventoCalendario,
                            week: {
                                event: ({ title }: { title: string }) => (
                                    <div title={title} className="truncate">
                                        {title}
                                    </div>
                                ),
                            },
                            day: {
                                event: ({ event }: { event: any }) => (
                                    <div title={event.title} className="truncate">
                                        {event.title}
                                    </div>
                                ),
                            },
                        }}

                        draggableAccessor={(evento: Aula) => !eventoBloqueado(evento)}
                        eventPropGetter={(evento: Aula) => {
                            const aulaDoPacoteAtual =
                                edit &&
                                evento.id != null &&
                                Number(evento.pacote_id) === Number(data.id);

                            const aulaSalvaDeOutroPacote =
                                evento.id != null &&
                                !aulaDoPacoteAtual;

                            if (!aulaSalvaDeOutroPacote) {
                                return {
                                    style: {
                                        background: "darkorange",
                                        borderColor: "darkorange",
                                    }
                                };
                            }
                            return { };
                        }}

                        defaultView={Views.MONTH}

                        views={[
                            Views.MONTH,
                            Views.WEEK,
                            Views.DAY,
                            Views.AGENDA,
                        ]}

                        culture="pt-BR"
                        selectable

                        onSelectSlot={adicionarEvento}

                        onSelectEvent={(evento: Aula) => {
                            setAula({
                                ...evento,
                                turma_id: evento.turma_id ?? evento.turma?.id ?? null,
                                endereco_id: evento.endereco_id ?? evento.endereco?.id ?? null,
                            });

                            setModalAberta(true);
                        }}
                        popup

                        messages={{
                            today: "Hoje",
                            previous: "Anterior",
                            next: "Próximo",
                            month: "Mês",
                            week: "Semana",
                            day: "Dia",
                            agenda: "Agenda",
                            date: "Data",
                            time: "Horário",
                            event: "Aula",
                            noEventsInRange: "Não há aulas neste período.",
                            showMore: (total: number) => `+ ${total} aulas`,
                        }}
                    />
                </CalendarioLoadingContext.Provider>
            </div>
        </form>
    );
}
