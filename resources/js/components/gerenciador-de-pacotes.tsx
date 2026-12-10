
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmblaOptionsType } from "embla-carousel";
import EmblaCarousel from "./embla-carousel/embla-carousel";
import { format } from "date-fns";
import Session from "./session";
import { EventoCalendario, GerenciadorDePacotesProps, PacoteGerenciado, SessionType } from "@/types";

function chavePacote(pacote: PacoteGerenciado): string {
    if (pacote.id != null) return String(pacote.id);

    return pacote.id_temporario ?? "";
}

export default function GerenciadorDePacotes({ turmas, pacotesDisponiveis, aulas, data, children }: GerenciadorDePacotesProps) {
    const [pacotes, setPacotes] = useState<PacoteGerenciado[]>([]);
    const [message, setMessage] = useState<SessionType>({ success: null, error: null });

    const [catalogoPacotes, setCatalogoPacotes] =
        useState(() =>
            pacotesDisponiveis.map(pacote => ({
                ...pacote,
                aulas: pacote.aulas ?? [],
            }))
        );

    const normalizarEventosIniciais = (lista: EventoCalendario[]): EventoCalendario[] => {
        return lista.map(evento => {
            const inicio = evento.dia && evento.horario
                ? new Date(`${evento.dia}T${evento.horario}`)
                : new Date();

            const fim = new Date(inicio);
            fim.setHours(fim.getHours() + 1);

            return {
                ...evento,
                start: inicio,
                end: fim,
                title: evento.alunos?.map(aluno => aluno.nome).join(" - ") ?? "",
            };
        });
    };

    const selecionarPacoteDoEvento = useCallback(
        (evento: EventoCalendario) => {
            const pertenceAoEvento = (pacote: Partial<PacoteGerenciado>) => {
                // 1. Primeiro tenta identificar pelo ID do pacote salvo.
                const mesmoIdNaoNulo = evento.pacote_id != null && pacote.id != null;
                const mesmoId = Number(evento.pacote_id) === Number(pacote.id);
                const mesmoPacoteSalvo = mesmoIdNaoNulo && mesmoId;

                // 2. Depois tenta identificar pelo ID temporário.
                const mesmoIdTemporarioNaoNulo = evento.pacote_temporario_id != null && pacote.id_temporario != null;
                const mesmoIdTemporario = String(evento.pacote_temporario_id) === String(pacote.id_temporario);
                const mesmoPacoteTemporario = mesmoIdTemporarioNaoNulo && mesmoIdTemporario;

                // 3. Por último, procura a própria aula dentro do pacote.
                const mesmaAula =
                    (pacote.aulas ?? []).some(aula => {
                        const mesmaAulaIdNaoNula = evento.id != null && aula.id != null;
                        const mesmaAulaId = Number(evento.id) === Number(aula.id);
                        
                        if (mesmaAulaIdNaoNula) return mesmaAulaId;

                        const idTemporarioEvento = evento.id_temporario;
                        const idTemporarioAula = aula.id_temporario;
                        const mesmoIdTemporario = String(idTemporarioAula) === String(idTemporarioEvento);
                        const mesmoIdTemporarioNaoNulo = idTemporarioEvento != null && idTemporarioAula != null;
                        
                        return (mesmoIdTemporarioNaoNulo && mesmoIdTemporario);
                    });

                return mesmoPacoteSalvo || mesmoPacoteTemporario || mesmaAula;
            };

            // Primeiro procura nos pacotes em manipulação.
            // Depois procura no catálogo completo.
            const pacoteEncontrado =
                pacotes.find(pertenceAoEvento) ??
                catalogoPacotes.find(pertenceAoEvento);

            if (!pacoteEncontrado) {
                setMessage({
                    success: null,
                    error: "Pacote não encontrado para o evento selecionado.",
                });
                return;
            }

            const chave = pacoteEncontrado.id != null
                ? String(pacoteEncontrado.id)
                : pacoteEncontrado.id_temporario ?? null;

            if (!chave) return;

            const pacoteNormalizado = {
                ...pacoteEncontrado,
                title: pacoteEncontrado.title ?? "",
                aulas: pacoteEncontrado.aulas ?? [],
            };

            // Acrescenta o pacote à lista de cartões somente se necessário.
            setPacotes(prev => {
                const jaExiste = prev.some(pacote => chavePacote(pacote) === chave);

                return jaExiste
                    ? prev
                    : [...prev, pacoteNormalizado];
            });

            setPacoteSelecionadoId(chave);
        },
        [pacotes, catalogoPacotes]
    );

    const [eventos, setEventos] = useState<EventoCalendario[]>(() => normalizarEventosIniciais(aulas));
    const [pacoteSelecionadoId, setPacoteSelecionadoId] = useState<string | null>(null);

    const pacoteSelecionado = useMemo(
        () =>
            pacotes.find(
                (pacote) => chavePacote(pacote) === pacoteSelecionadoId
            ) ?? null,
        [pacotes, pacoteSelecionadoId]
    );

    function criarPacote() {
        const id_temporario = `novo-${Date.now()}`;

        const novoPacote: PacoteGerenciado = {
            ativo: true,
            valor: 0,
            valor_formatado: "R$ 0,00",
            vigencia: "",
            aulas: [],
            turmas: [],

            id_temporario,
            title: "Novo pacote",
        };

        setPacotes(prev => [...prev, novoPacote]);
        setPacoteSelecionadoId(id_temporario);
    }

    const atualizarPacote = useCallback(
        (pacoteAtualizado: PacoteGerenciado) => {
            setPacotes(prev => {
                const chave = chavePacote(pacoteAtualizado);

                if (!chave) return prev;

                return prev.map(pacote =>
                    chavePacote(pacote) === chave
                        ? { ...pacote, ...pacoteAtualizado }
                        : pacote
                );
            });
        },
        []
    );

    function atualizarAula(aulaAtualizada: EventoCalendario) {
        setPacotes(prev =>
            prev.map(pacote => {
                const mesmoIdNaoNulo = aulaAtualizada.pacote_id != null && pacote.id != null;
                const mesmoPacote = Number(aulaAtualizada.pacote_id) === Number(pacote.id);
                const mesmoPacoteTemporario = String(aulaAtualizada.pacote_temporario_id) === String(pacote.id_temporario);

                const pertenceAoPacote = mesmoIdNaoNulo
                    ? mesmoPacote
                    : mesmoPacoteTemporario;

                if (!pertenceAoPacote) return pacote;

                return {
                    ...pacote,
                    aulas: pacote.aulas.map(aula =>
                        String(aula.id ?? aula.id_temporario) === String(aulaAtualizada.id ?? aulaAtualizada.id_temporario)
                            ? aulaAtualizada
                            : aula
                    ),
                };
            })
        );
    }

    function adicionarAula(aula: EventoCalendario) {
        if (!pacoteSelecionado) return;

        const novaAula = {
            ...aula,
            pacote_id: pacoteSelecionado.id,
            pacote_temporario_id: pacoteSelecionado.id ?? pacoteSelecionado.id_temporario,
        };

        atualizarPacote({
            ...pacoteSelecionado,
            aulas: [...pacoteSelecionado.aulas, novaAula],
        });
    }

    function removerAula(aulaRemovida: EventoCalendario) {
        if (!pacoteSelecionado) return;

        atualizarPacote({
            ...pacoteSelecionado,
            aulas: pacoteSelecionado.aulas.filter(aula =>
                String(aula.id ?? aula.id_temporario) !== String(aulaRemovida.id ?? aulaRemovida.id_temporario)
            ),
        });
    }

    const selecionarPacotesDoMes = () => {
        const pacotesComAulasNoMes = pacotesDisponiveis.filter(pacote => pacote.aulas.filter(aula => aula.dia.startsWith(format(data, 'yyyy-MM'))).length > 0);

        if (pacotesComAulasNoMes.length > 0) {
            const idsPacotes = pacotesComAulasNoMes.map(pacote => chavePacote(pacote)).filter(Boolean) as string[];
            setPacoteSelecionadoId(idsPacotes[0]);
            setPacotes(pacotesComAulasNoMes);
        } else {
            setMessage({
                success: null,
                error: "Nenhum pacote com aulas foi encontrado.",
            });
        }        
    }

    const OPTIONS: EmblaOptionsType = { dragFree: true }

    useEffect(() => {
        if (!pacotesDisponiveis.length) return;

        setCatalogoPacotes(prev => {
            const mapa = new Map(
                prev.map(pacote => [chavePacote(pacote), pacote])
            );

            pacotesDisponiveis.forEach(pacote => {
                const chave = chavePacote(pacote);

                if (chave) {
                    mapa.set(chave, {
                        ...mapa.get(chave),
                        ...pacote,
                        aulas: pacote.aulas ?? [],
                    });
                }
            });

            return Array.from(mapa.values());
        });
    }, [pacotesDisponiveis]);

    return (
        <div className="relative grid gap-4 w-full p-4">
            <Session className="z-50" session={message} />
            <div className="flex flex-col gap-2 z-20 ">
                <div className="flex items-end justify-between">
                    {!!pacotes.length && <h1 className="text-xl font-bold bg-gray-900 px-4 py-2 rounded-md">
                        Gerenciador de pacotes
                    </h1>}
                    
                    <div className="flex gap-2 ml-auto">
                        <button
                            type="button"
                            onClick={selecionarPacotesDoMes}
                            className="cursor-pointer rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                            children="Selecionar pacotes do mês"
                        />
                        <button
                            type="button"
                            onClick={criarPacote}
                            className="cursor-pointer rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                            children="Criar pacote novo"
                        />
                    </div>
                </div>
                <EmblaCarousel
                    slides={pacotes}
                    options={OPTIONS}
                    turmas={turmas}
                    pacotes={pacotes}
                    setMessage={setMessage}
                    setPacotes={setPacotes}
                    setCatalogoPacotes={setCatalogoPacotes}
                    setEventos={setEventos}
                    pacoteSelecionadoId={pacoteSelecionadoId}
                    setPacoteSelecionadoId={setPacoteSelecionadoId}
                    chavePacote={chavePacote}
                />
            </div>

            <div className="grid gap-2">
                {pacoteSelecionado && (
                    <h2 className="text-lg font-semibold">
                        {pacoteSelecionado.id
                            ? "Editando aulas"
                            : "Editando novo pacote"}
                    </h2>
                )}

                {children?.({
                    pacotes,
                    selecionarPacoteDoEvento,
                    pacoteSelecionado,
                    atualizarPacote,
                    atualizarAula,
                    adicionarAula,
                    removerAula,
                    eventos,
                    setEventos,
                })}
            </div>
        </div>
    );
}
