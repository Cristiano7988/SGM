
import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { EmblaOptionsType } from 'embla-carousel';
import useEmblaCarousel from 'embla-carousel-react';
import axios from 'axios';
import { ScrollBar, useScrollBar } from './embla-carousel-scrollbar';
import '../../../css/embla-carousel.css';
import type { Aluno, Turma, Deslocamento } from '@/types/models';
import { Loader2, X } from 'lucide-react';
import { EventoCalendario, PacoteGerenciado, SessionType } from '@/types';

// ---------------------------------------------------------
// Tipos auxiliares
// ---------------------------------------------------------

type PropType = {
    slides: PacoteGerenciado[];
    options?: EmblaOptionsType;
    // Dependências recebidas do componente pai
    turmas: Turma[];
    pacotes: PacoteGerenciado[];
    setMessage: Dispatch<SetStateAction<SessionType>>;
    setPacotes: Dispatch<SetStateAction<PacoteGerenciado[]>>;
    setCatalogoPacotes: Dispatch<SetStateAction<PacoteGerenciado[]>>;
    setEventos: Dispatch<SetStateAction<EventoCalendario[]>>;
    pacoteSelecionadoId: string | null;
    setPacoteSelecionadoId: Dispatch<SetStateAction<string | null>>;
    chavePacote: (pacote: PacoteGerenciado) => string;
};

// ---------------------------------------------------------
// Componente
// ---------------------------------------------------------

const EmblaCarousel = (props: PropType) => {
    const {
        slides,
        options,
        turmas,
        pacotes,
        setMessage,
        setPacotes,
        setCatalogoPacotes,
        setEventos,
        pacoteSelecionadoId,
        setPacoteSelecionadoId,
        chavePacote,
    } = props;

    const [emblaRef, emblaApi] = useEmblaCarousel(options);

    const [salvando, setSalvando] = useState<Record<string, boolean>>({});
    const [excluindo, setExcluindo] = useState<Record<string, boolean>>({});

    const { value, onScrollBarChange } = useScrollBar(emblaApi);

    // -----------------------------------------------------
    // Formatação
    // -----------------------------------------------------

    function formatarValor(valor: number) {
        return Number(valor ?? 0).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        });
    }

    // -----------------------------------------------------
    // Resumo do pacote
    // -----------------------------------------------------

    function resumo(pacote: PacoteGerenciado) {
        const total = pacote.aulas?.length ?? 0;

        const valor = (pacote.aulas ?? []).reduce((soma, aula) => {
            const quantidadeAlunos = aula.alunos?.length ?? 0;

            const turma =
                aula.turma ??
                turmas.find(item => Number(item.id) === Number(aula.turma_id));

            return (
                soma +
                Number(turma?.valor ?? 0) * quantidadeAlunos +
                Number(aula.taxa_de_deslocamento ?? 0)
            );
        }, 0);

        return { total, valor };
    }

    // -----------------------------------------------------
    // Tirar pacote da seleção
    // -----------------------------------------------------

    function tirarDaSelecao(pacote: PacoteGerenciado) {
        const chave = String(chavePacote(pacote));

        // Preserva o pacote no catálogo para poder selecioná-lo novamente.
        setCatalogoPacotes(prev => {
            const jaExiste = prev.some(
                item => String(chavePacote(item)) === chave
            );

            return jaExiste
                ? prev.map(item =>
                    String(chavePacote(item)) === chave
                        ? { ...item, ...pacote }
                        : item
                )
                : [...prev, pacote];
        });

        const restantes = pacotes.filter(
            item => String(chavePacote(item)) !== chave
        );

        setPacotes(restantes);

        // Se o pacote retirado estava selecionado,
        // seleciona outro que permaneça na lista.
        if (String(pacoteSelecionadoId) === chave) {
            setPacoteSelecionadoId(
                restantes.length > 0
                    ? chavePacote(restantes[0])
                    : null
            );
        }
    }

    // -----------------------------------------------------
    // Salvar pacote
    // -----------------------------------------------------

    async function salvarPacote(pacote: PacoteGerenciado) {
        const chave = String(chavePacote(pacote));

        setSalvando(prev => ({ ...prev, [chave]: true }));

        try {
            const payload = {
                ativo: pacote.ativo ?? true,
                valor: pacote.valor ?? 0,

                aulas: pacote.aulas.map(aula => ({
                    id: aula.id ?? null,
                    dia: aula.dia,
                    horario: aula.horario,

                    turma_id: aula.turma_id ?? aula.turma?.id,
                    endereco_id: aula.endereco_id ?? aula.endereco?.id,

                    valor: aula.valor ?? 0,
                    taxa_de_deslocamento: aula.taxa_de_deslocamento ?? 0,
                    tempo_de_deslocamento: aula.tempo_de_deslocamento ?? 0,
                    distancia: aula.distancia ?? 0,

                    alunos: (aula.alunos ?? []).map((aluno: Aluno) => ({
                        id: aluno.id,
                    })),

                    deslocamentos: (aula.deslocamentos ?? []).map((deslocamento: Deslocamento) => ({
                        id: deslocamento.id ?? null,
                        custo: deslocamento.custo || null,
                        meio: deslocamento.meio ?? 'carro',
                        partida: deslocamento.partida || null,
                        chegada: deslocamento.chegada || null,
                        origem_id: deslocamento.origem_id || null,
                        destino_id: deslocamento.destino_id || null,
                        user_id: deslocamento.user_id || null,
                    })),
                })),
            };

            const resposta = pacote.id
                ? await axios.put(
                    route('pacotes.update', pacote.id),
                    payload
                )
                : await axios.post(
                    route('pacotes.store'),
                    payload
                );

            const pacoteSalvo = resposta.data?.pacote ?? resposta.data;

            if (!pacoteSalvo?.id) throw new Error('O servidor não retornou o pacote salvo.');

            setMessage(resposta.data?.session);
            setEventos(prev =>
                prev.map(evento => {
                    const pertenceAoPacote =
                        pacote.id != null
                            ? Number(evento.pacote_id) === Number(pacote.id)
                            : evento.pacote_temporario_id === pacote.id_temporario;

                    if (!pertenceAoPacote) return evento;

                    return {
                        ...evento,
                        pacote_id: pacoteSalvo.id,
                        pacote_temporario_id: undefined,
                    };
                })
            );

            const pacoteAtualizado: PacoteGerenciado = {
                ...pacoteSalvo,
                aulas: pacoteSalvo.aulas ?? pacote.aulas,
                id_temporario: undefined,
            };

            setCatalogoPacotes(prev => {
                const existe = prev.some(item => chavePacote(item) === String(pacote.id));

                if (existe) {
                    return prev.map(item =>
                        chavePacote(item) === String(pacote.id)
                            ? pacoteAtualizado
                            : item
                    );
                }

                return [...prev, pacoteAtualizado];
            });

            const restantes = pacotes.filter(item => chavePacote(item) !== chave);

            setPacotes(restantes);

            setPacoteSelecionadoId(
                restantes.length > 0
                    ? chavePacote(restantes[0])
                    : null
            );

        } catch (erro: any) {
            console.error('Erro ao salvar pacote:', erro);

            setMessage(erro.response?.data?.session);
        } finally {
            setSalvando(prev => ({ ...prev, [chave]: false }));
        }
    }

    // -----------------------------------------------------
    // Nomes dos alunos
    // -----------------------------------------------------

    function nomesDosAlunos(pacote: PacoteGerenciado): string {
        return [
            ...new Set(
                (pacote.aulas ?? []).flatMap(aula =>
                    (aula.alunos ?? []).map((aluno: Aluno) => aluno.nome)
                )
            ),
        ].join(' - ');
    }

    // -----------------------------------------------------
    // Excluir pacote
    // -----------------------------------------------------

    async function excluirPacote(pacote: PacoteGerenciado) {
        const chave = String(chavePacote(pacote));

        if (!window.confirm('Deseja realmente excluir este pacote?')) return;

        // Identifica os pacotes que permanecerão ativos.
        const pacotesRestantes = pacotes.filter(item => String(chavePacote(item)) !== chave);

        // Remove o pacote e suas aulas dos estados locais.
        function removerDosEstados() {
            setPacotes(pacotesRestantes);

            setEventos(prev =>
                prev.filter(evento => {
                    if (pacote.id != null) return String(evento.pacote_id) !== String(pacote.id);

                    return String(evento.pacote_temporario_id) !== String(pacote.id_temporario);
                })
            );

            // Pacotes salvos também precisam sair do catálogo.
            if (pacote.id != null) {
                setCatalogoPacotes(prev =>
                    prev.filter(
                        item => String(item.id) !== String(pacote.id)
                    )
                );
            }

            // Se o pacote excluído estava selecionado,
            // seleciona outro pacote disponível.
            if (String(pacoteSelecionadoId) === chave) {
                setPacoteSelecionadoId(
                    pacotesRestantes.length > 0
                        ? chavePacote(pacotesRestantes[0])
                        : null
                );
            }
        }

        // Pacote temporário: basta remover dos estados locais.
        if (!pacote.id) {
            removerDosEstados();
            return;
        }

        setExcluindo(prev => ({ ...prev, [chave]: true }));

        try {
            const resposta = await axios.delete(route('pacotes.destroy', pacote.id));

            setMessage(resposta.data?.session);
            // Só altera a interface depois da confirmação do servidor.
            removerDosEstados();
        } catch (erro: any) {
            setMessage(erro.response?.data?.session);
        } finally {
            setExcluindo(prev => ({ ...prev, [chave]: false }));
        }
    }

    // -----------------------------------------------------
    // Renderização
    // -----------------------------------------------------

    return (
        <section className="embla">
            <div className="embla__viewport" ref={emblaRef}>
                <div className="embla__container">
                    {slides.map((pacoteOriginal: PacoteGerenciado) => {
                        const pacote = pacoteOriginal;

                        const chave = String(chavePacote(pacote) ?? '');

                        const selecionado = chave === String(pacoteSelecionadoId);

                        const dados = resumo(pacote);

                        return (
                            <div key={chave} className="embla__slide">
                                <div
                                    className={`embla__slide__number relative h-full rounded-lg shadow-xl border p-4 ${
                                        selecionado
                                            ? 'border-blue-500 bg-gray-80 dark:bg-gray-800'
                                            : 'border-gray-200 bg-gray-100 dark:bg-gray-900 dark:border-gray-700'
                                    }`}
                                >
                                    <div className="grid items-center justify-between gap-4">
                                        {(salvando[chave] || excluindo[chave]) ? (
                                            <div className="flex flex-col items-center gap-2 p-3">
                                                <Loader2 className="h-5 w-5 animate-spin" />

                                                <span className="text-gray-700 dark:text-gray-200">
                                                    {salvando[chave]
                                                        ? 'Salvando '
                                                        : 'Excluindo '}
                                                    pacote...
                                                </span>
                                            </div>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPacoteSelecionadoId(chave)
                                                    }
                                                    className="min-w-0 flex-1 text-left"
                                                >
                                                    <strong>
                                                        {pacote.id
                                                            ? nomesDosAlunos(pacote)
                                                            : 'Novo pacote'}
                                                    </strong>

                                                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                                                        {dados.total} aulas · {formatarValor(dados.valor)}
                                                    </p>
                                                </button>

                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => salvarPacote(pacote)}
                                                        disabled={salvando[chave]}
                                                        className="cursor-pointer rounded-md bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-50"
                                                    >
                                                        Salvar
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => excluirPacote(pacote)}
                                                        disabled={excluindo[chave]}
                                                        className="cursor-pointer rounded-md bg-red-600 px-3 py-2 text-sm text-white disabled:opacity-50"
                                                    >
                                                        Excluir
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <X
                                        onClick={() => tirarDaSelecao(pacote)}
                                        aria-label="Tirar pacote da seleção"
                                        className="cursor-pointer absolute p-1.5 right-2 top-2 h-7 w-7 rounded-full text-gray-500 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950"
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {pacotes.length >= 5 && (
                <ScrollBar
                    value={value}
                    onChange={onScrollBarChange}
                />
            )}
        </section>
    );
};

export default EmblaCarousel;
